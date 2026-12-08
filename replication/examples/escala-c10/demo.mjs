// Recorrido del taller: proyecta la carga de la red ficticia de reservas, dice qué
// límite llega primero, cuántas instancias hacen falta y cómo se reparten, aplica un
// límite de tasa compartido y ejecuta una prueba de carga contra un servicio en memoria.
// No usa red ni escribe archivos. Uso: npm start --prefix replication/examples/escala-c10
import { readFile } from 'node:fs/promises';
import { proyectarCarga } from './modelo-carga.mjs';
import { evaluarLimites, instanciasNecesarias, crearEnrutador } from './particion.mjs';
import { crearAlmacenMemoria, crearLimitador } from './limite-tasa.mjs';
import { ejecutarPruebaCarga } from './prueba-carga.mjs';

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

console.log(JSON.stringify({
  kind: 'taller-escala-local',
  marca: proyeccion.marca,
  aviso: escenario.aviso,
  niveles,
  repartoNivelDiseno: { instancias: diseno.instancias, reservasPorInstancia: reparto },
  limiteDeTasa: { solicitudes: 15, permitidas, maximo: 10, instancias: 2 },
  pruebaDeCarga: carga,
}, null, 2));
