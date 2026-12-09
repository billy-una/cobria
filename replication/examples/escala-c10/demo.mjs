// Recorrido del taller: proyecta la carga de la red ficticia de reservas, dice qué
// límite llega primero, cuántas instancias hacen falta y cómo se reparten, aplica un
// límite de tasa compartido, ejecuta una prueba de carga contra un servicio en memoria y
// revisa la seguridad web: cabeceras, CORS, subidas, aislamiento y política por ambiente.
// Por último evalúa el alcance mundial: región, latencia por zona, conexiones y caché.
// No usa red ni escribe archivos. Uso: npm start --prefix replication/examples/escala-c10
import { readFile } from 'node:fs/promises';
import { proyectarCarga } from './modelo-carga.mjs';
import { evaluarLimites, instanciasNecesarias, crearEnrutador } from './particion.mjs';
import { crearAlmacenMemoria, crearLimitador } from './limite-tasa.mjs';
import { ejecutarPruebaCarga } from './prueba-carga.mjs';
import { evaluarCabeceras, generarNonce, politicaEstricta, crearCors } from './cabeceras.mjs';
import { crearCuarentena, analizadorDemostrativo } from './subidas.mjs';
import { probarAislamiento } from './aislamiento.mjs';
import { crearServicioPatrullas, casosPatrullas } from './servicio-patrullas.mjs';
import { evaluarPolitica } from './politica-seguridad.mjs';
import { elegirRegion, evaluarZonas, crearGrupoConexiones, crearMonitorConexion } from './conexion.mjs';

const escenario = JSON.parse(await readFile(new URL('./escenario.json', import.meta.url), 'utf8'));
const { limitesPorInstancia: limites, usoObjetivo } = escenario;
const proyeccion = proyectarCarga(escenario);

const niveles = proyeccion.niveles.map(n => {
  const instancias = instanciasNecesarias(n.total, limites, usoObjetivo);
  return { nivel: n.id, unidades: n.unidades, carga: n.total, conUnaInstancia: evaluarLimites(n.total, limites), instancias };
});

// Reparto de las reservas del nivel de diseño entre las instancias calculadas.
const diseno = niveles.at(-1);
const enrutador = crearEnrutador({ instancias: diseno.instancias });
const reparto = Array(diseno.instancias).fill(0);
for (let i = 0; i < diseno.unidades; i++) reparto[enrutador.instancia(`reserva-${i}`)]++;

// Dos instancias del servicio comparten el almacén del límite de tasa.
const almacen = crearAlmacenMemoria();
const instanciasServicio = [crearLimitador({ almacen, maximo: 10, ventanaMs: 60_000 }), crearLimitador({ almacen, maximo: 10, ventanaMs: 60_000 })];
let permitidas = 0;
for (let i = 0; i < 15; i++) if ((await instanciasServicio[i % 2].comprobar({ actorId: 'guardaparque-1', ambito: 'reserva-sur' })).permitido) permitidas++;

// Servicio en memoria: leer es rápido, escribir tarda un poco más.
const datos = new Map();
const carga = await ejecutarPruebaCarga({
  semilla: 2026, solicitudes: 2000, concurrencia: 20,
  escenarios: [
    { nombre: 'consultar-patrullas', peso: 8, operacion: async () => { await new Promise(r => setImmediate(r)); return datos.get('reserva-sur'); } },
    { nombre: 'registrar-patrulla', peso: 2, operacion: async () => { await new Promise(r => setTimeout(r, 1)); datos.set('reserva-sur', Date.now()); } },
  ],
});

// Seguridad web. Primero dos juegos de cabeceras: uno con 'unsafe-inline' y otro con nonce.
const base = { 'Strict-Transport-Security': 'max-age=31536000', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' };
const cabeceras = {
  conUnsafeInline: evaluarCabeceras({ ...base, 'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'" }).hallazgos.map(h => h.code),
  conNonce: evaluarCabeceras({ ...base, 'Content-Security-Policy': politicaEstricta({ nonce: generarNonce() }) }).hallazgos.map(h => h.code),
};
const cors = crearCors({ ambiente: 'produccion', origenes: { produccion: ['https://reservas.example.org'] } });

// Una foto pasa la cuarentena; un PDF con acciones automáticas se rechaza.
const cuarentena = crearCuarentena({ tamanoMaximo: 5_000_000, tiposPermitidos: ['image/png', 'application/pdf'], analizar: analizadorDemostrativo });
const quien = { actorId: 'guardaparque-1', ambito: 'reserva-sur' };
const foto = await cuarentena.recibir({ ...quien, nombre: 'huella.png', bytes: Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]) });
const pdf = await cuarentena.recibir({ ...quien, nombre: 'informe.pdf', bytes: Buffer.from('%PDF-1.7\n/OpenAction << /S /JavaScript >>\n%%EOF', 'latin1') });
const subidas = [await cuarentena.liberar(foto.id), await cuarentena.liberar(pdf.id)].map(({ estado, motivo }) => ({ estado, ...(motivo ? { motivo } : {}) }));

// Caso negativo por endpoint: el servicio correcto y uno que olvida el ámbito al borrar.
const aislar = servicio => probarAislamiento({
  endpoints: casosPatrullas, llamar: servicio.llamar, crear: servicio.crear,
  rutaPropia: id => `/patrullas/${id}`, inquilinos: ['reserva-sur', 'reserva-norte'], declarados: servicio.endpoints,
});
const aislamiento = {
  correcto: await aislar(crearServicioPatrullas()),
  olvidaAmbitoAlBorrar: await aislar(crearServicioPatrullas({ olvidarAmbitoEn: ['borrar'] })),
};
const politica = evaluarPolitica(JSON.parse(await readFile(new URL('./seguridad.json', import.meta.url), 'utf8')));

// Alcance mundial: qué región conviene, y cuánto cambia si se juntan las consultas.
const alcance = JSON.parse(await readFile(new URL('./alcance.json', import.meta.url), 'utf8'));
const regionMundial = elegirRegion({ candidatas: alcance.candidatas, zonas: alcance.zonas, consultasEnSerie: alcance.consultasEnSerie.valor, factorRuta: alcance.factorRuta.valor });
const resumenZonas = opciones => evaluarZonas({ region: alcance.candidatas.find(c => c.nombre === regionMundial.elegida), zonas: alcance.zonas, factorRuta: alcance.factorRuta.valor, ...opciones })
  .map(({ zona, minimoMs, presupuestoMs, cumple }) => ({ zona, minimoMs, presupuestoMs, cumple }));
let aperturas = 0;
const grupo = crearGrupoConexiones({ abrir: async () => ({ id: ++aperturas }), maximo: 4 });
await Promise.all(Array.from({ length: 200 }, () => grupo.usar(async () => new Promise(r => setImmediate(r)))));
let baseResponde = true;
const monitor = crearMonitorConexion({ sondear: async () => { if (!baseResponde) throw new Error('sin respuesta'); }, tiempoMaximoMs: 100, fallasParaCaida: 2 });
const estados = [(await monitor.actualizar({ navegadorEnLinea: true })).estado];
baseResponde = false;
for (let i = 0; i < 2; i++) estados.push((await monitor.actualizar({ navegadorEnLinea: true })).estado);

console.log(JSON.stringify({
  kind: 'taller-escala-local',
  marca: proyeccion.marca,
  aviso: escenario.aviso,
  niveles,
  repartoNivelDiseno: { instancias: diseno.instancias, reservasPorInstancia: reparto },
  limiteDeTasa: { solicitudes: 15, permitidas, maximo: 10, instancias: 2 },
  pruebaDeCarga: carga,
  seguridadWeb: {
    cabeceras,
    cors: { permitido: cors.cabeceras('https://reservas.example.org') !== null, ajeno: cors.cabeceras('https://otro.example.net') },
    subidas,
    aislamiento: Object.fromEntries(Object.entries(aislamiento).map(([k, r]) => [k, { ok: r.ok, fallas: r.fallas, ...(r.code ? { code: r.code } : {}) }])),
    politica,
  },
  alcanceMundial: {
    aviso: alcance.aviso,
    elegida: regionMundial.elegida,
    coberturaPorRegion: Object.fromEntries(regionMundial.candidatas.map(c => [c.region, c.cubiertos])),
    tresConsultasEnSerie: resumenZonas({ consultasEnSerie: alcance.consultasEnSerie.valor }),
    unaConsulta: resumenZonas({ consultasEnSerie: 1 }),
    conexiones: { operaciones: 200, ...grupo.estadisticas() },
    estadosDeLaBase: estados,
  },
}, null, 2));
