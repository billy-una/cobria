// Recorrido del taller: la tienda y las visitas guiadas de la reserva natural del
// proyecto integrador. Lee montos, reparte el pago de una visita entre la guía principal y dos asistentes,
// convierte dólares a colones con un tipo de cambio que declara su procedencia, registra
// cobros en un libro que solo se anexa, sigue un pago con avisos repetidos y fuera de
// orden, y lo concilia con el corte de un proveedor simulado. Después migra el inventario
// de una tienda a un libro de movimientos, con un lote interrumpido y su reanudación, y
// muestra trabajos en segundo plano, cupos de visitas que vencen y el «hoy» del negocio.
// Después declara un proveedor externo y abre su cortacircuito, y por último decide la salida.
// No usa red ni escribe archivos. Uso: npm start --prefix replication/examples/negocio-c11
import { crearMonto, desdeTexto, multiplicar, convertir, repartir, formatear, crearLibro } from './dinero.mjs';
import { crearPagos } from './pagos.mjs';
import { crearVerificador, firmarAviso } from './webhook.mjs';
import { crearTienda, planificar, crearMigrador, revisarDatosMaestros } from './migracion.mjs';
import { crearCola, crearCupos, hoyEn } from './trabajos.mjs';
import { declararProveedor, promover, crearCliente } from './proveedor.mjs';
import { declararTipos, crearPreferencias, crearBandeja } from './notificaciones.mjs';
import { declararPrecios, costoPorPlan, alertas, conDefecto } from './costo.mjs';
import { crearPuertas, avanzarPuerta, registrarAceptacion, resumenAceptacion, decidirSalida, crearBitacora } from './salida.mjs';

// Todas las cifras son didácticas; el tipo de cambio no es una cotización real.
const visita = desdeTexto('45.00', 'USD');
const descuentoEstudiante = multiplicar(visita, '0.85');
// La guía principal recibe doble parte; el céntimo que sobra no se pierde.
const guias = repartir(descuentoEstudiante, [2, 1, 1]);
const enColones = convertir(descuentoEstudiante, { a: 'CRC', tasa: '512.35', fuente: 'tasa didáctica del taller', fecha: '2026-12-08' });

const libro = crearLibro();
// El proveedor simulado firma cada aviso; los pagos solo aceptan avisos verificados.
const SECRETO_DEMO = 'secreto-de-demostracion', T_DEMO = 1_766_400_000;
const pagos = crearPagos({ libro, verificador: crearVerificador({ secretos: { 'k-1': SECRETO_DEMO }, reloj: () => T_DEMO * 1000 }) });
const firmado = evento => { const cuerpo = JSON.stringify(evento); return [Buffer.from(cuerpo), firmarAviso({ cuerpo, secreto: SECRETO_DEMO, kid: 'k-1', t: T_DEMO })]; };
pagos.crearIntencion({ id: 'p-1', referencia: 'VIS-0042', monto: descuentoEstudiante });
const avisos = [
  { eventoId: 'ev-2', pagoId: 'p-1', tipo: 'capturado', monto: descuentoEstudiante }, // llega antes que la autorización
  { eventoId: 'ev-1', pagoId: 'p-1', tipo: 'autorizado', monto: descuentoEstudiante },
  { eventoId: 'ev-1', pagoId: 'p-1', tipo: 'autorizado', monto: descuentoEstudiante }, // repetido
  { eventoId: 'ev-3', pagoId: 'p-1', tipo: 'reembolsado', monto: desdeTexto('10.00', 'USD') },
  { eventoId: 'ev-4', pagoId: 'p-1', tipo: 'reembolsado', monto: desdeTexto('40.00', 'USD') }, // excede lo capturado
];
const resultados = avisos.map(a => ({ eventoId: a.eventoId, ...pagos.recibirAviso(...firmado(a)) }));
// Un aviso falsificado: cuerpo cambiado después de firmar. Se rechaza antes de leerlo.
const [, cabeceraFalsa] = firmado({ eventoId: 'ev-9', pagoId: 'p-1', tipo: 'cancelado' });
let avisoFalsificado;
try { pagos.recibirAviso(Buffer.from('{"eventoId":"ev-9","pagoId":"p-1","tipo":"capturado"}'), cabeceraFalsa); } catch (e) { avisoFalsificado = e.code; }
const conciliacion = pagos.conciliar([
  { referencia: 'VIS-0042', tipo: 'captura', monto: descuentoEstudiante },
  { referencia: 'VIS-0042', tipo: 'reembolso', monto: crearMonto(900, 'USD') },
]);

// Migración del inventario de la tienda de la reserva sur, sin cerrarla.
const tienda = crearTienda({
  'reserva-sur': { productos: { 'guia-aves': { nombre: 'Guía de aves', existencias: 12 }, 'camiseta-colibri': { nombre: 'Camiseta colibrí', existencias: 30 }, 'mapa': { nombre: 'Mapa de senderos', existencias: 45 } } },
  'reserva-norte': { productos: { 'guia-aves': { nombre: 'Guía de aves', existencias: 7 } } },
});
const migrador = crearMigrador(tienda);
const plan = planificar({ runId: 'inv-2026-12-08', inquilino: 'reserva-sur', asOf: '2026-12-08', origen: tienda.exportar('reserva-sur'), tamanoLote: 2 });
const confirmacion = migrador.confirmacionDe(plan);
const simulacro = migrador.simulacro(plan);
const pasos = [migrador.aplicarLote(plan, { lote: 0, confirmacion })];
try { migrador.aplicarLote(plan, { lote: 1, confirmacion, interrumpirDespuesDe: 0 }); } catch (e) { pasos.push({ lote: 1, code: e.code }); }
pasos.push(migrador.aplicarLote(plan, { lote: 1, confirmacion }));
const datosMaestros = revisarDatosMaestros({ razonSocial: 'Reserva Sur', moneda: 'CRC', zonaHoraria: 'America/Costa_Rica', telefono: '2222-3333' }, ['razonSocial', 'moneda', 'zonaHoraria', 'telefono']);
const activacion = migrador.activar(plan, { datosMaestros });

// Trabajo en segundo plano con un reloj simulado: un trabajador lento pierde su lease.
let ahora = Date.UTC(2026, 11, 9, 3, 30);
const reloj = () => ahora;
const cola = crearCola({ reloj, duracionLeaseMs: 30_000 });
cola.encolar({ id: 'miniatura-foto-7', tipo: 'miniatura' });
cola.encolar({ id: 'miniatura-foto-7', tipo: 'miniatura' }); // la cola lo entrega dos veces
const lento = cola.reclamar('trabajador-1');
ahora += 31_000;
const rapido = cola.reclamar('trabajador-2');
cola.completar(rapido.id, rapido.token, 'lista');
// El lento termina después: el trabajo ya está completo, así que no escribe otra vez.
const tarde = cola.completar(lento.id, lento.token, 'tarde');
const cupos = crearCupos({ reloj, salidas: { 'colibries-06h': 10 } });
cupos.retener({ id: 'r-1', salidaId: 'colibries-06h', personas: 6, minutos: 10 });
let sobreventa;
try { cupos.retener({ id: 'r-2', salidaId: 'colibries-06h', personas: 5, minutos: 10 }); } catch (e) { sobreventa = e.code; }
ahora += 11 * 60_000;
const pasada = cupos.liberarVencidas({ limite: 100 });

// Proveedor externo simulado: contrato, rechazo de un secreto directo, una prueba sintética
// que no cuenta como certificación y un cortacircuito que se abre.
const contrato = declararProveedor({ dominio: 'pagos', proveedor: 'pasarela-demo', ambiente: 'staging', estado: 'sandbox',
  secreto: { referencia: 'secretos/pagos/staging/clave-api' }, timeoutMs: 2_000,
  reintentos: { max: 1, esperaBaseMs: 100 }, cortacircuito: { umbralFallos: 2, enfriamientoMs: 60_000 } });
const codigoDe = f => { try { f(); } catch (e) { return e.code; } };
const secretoDirecto = codigoDe(() => declararProveedor({ ...contrato, apiKey: 'no-se-escribe-aqui' }));
const sinteticaComoCertificado = codigoDe(() => promover(contrato, 'certificado', { tipo: 'prueba-sintetica', referencia: 'test/pagos', fecha: '2026-12-08' }));
const clienteProveedor = crearCliente({ contrato, resolverSecreto: async () => 'valor-simulado', reloj: () => ahora, esperar: async () => {},
  adaptador: () => { throw Object.assign(new Error('503'), { code: 'PROVIDER_UNAVAILABLE', transitorio: true }); } });
const llamadas = [];
for (const clave of ['c-1', 'c-2']) await clienteProveedor.llamar('capturar', {}, { claveIdempotente: clave }).catch(e => llamadas.push(e.code));

// Salida a producción: la tienda no puede salir «lista» con una puerta crítica sin probar.
const puertas = crearPuertas([{ id: 'respaldo', nombre: 'Respaldo restaurado', responsable: 'operaciones' },
  { id: 'manual-usuario', nombre: 'Manual de usuario', responsable: 'soporte', critica: false }]);
const escenariosTienda = [{ id: 'vender-en-tienda', roles: ['cajero'] }];
const aceptacionTienda = resumenAceptacion(escenariosTienda, [registrarAceptacion(escenariosTienda,
  { persona: 'cajero-1', rol: 'cajero', escenario: 'vender-en-tienda', resultado: 'aprobado', fecha: '2026-12-10' })]);
const firma = { decide: 'responsable-producto', fecha: '2026-12-12' };
const intentoListo = codigoDe(() => decidirSalida({ puertas, aceptacion: aceptacionTienda, propuesta: 'listo', ...firma }));
puertas[0] = avanzarPuerta(avanzarPuerta(puertas[0], 'documentada', { tipo: 'documento', referencia: 'manuales/42', fecha: '2026-12-01' }),
  'probada-staging', { tipo: 'prueba', ambiente: 'staging', referencia: 'staging/restauracion-01', fecha: '2026-12-05' });
const decisionSalida = decidirSalida({ puertas, aceptacion: aceptacionTienda, propuesta: 'salir-con-restricciones', ...firma,
  restricciones: ['Soporte responde por teléfono hasta publicar el manual de usuario'] });
const bitacora = crearBitacora({ reloj: () => ahora });
const incidente = bitacora.abrir({ sintoma: 'venta cobrada sin confirmación', errorObservable: 'Pago capturado sin pedido', impacto: { dineroODatosIncorrectos: true } });

// Notificaciones: el aviso de pago llega una vez aunque se encole dos veces.
const tiposAviso = declararTipos([{ id: 'pago-confirmado', canales: ['app', 'correo'], transaccional: true }]);
const correosEnviados = [];
const bandeja = crearBandeja({ tipos: tiposAviso, preferencias: crearPreferencias(tiposAviso), reloj: () => ahora,
  canales: { correo: async m => { correosEnviados.push(m.clave); } } });
const visitante = { id: 'visitante-1', contactos: { correo: 'visitante@example.test' } };
bandeja.encolar({ clave: 'aviso-pago-1', usuario: visitante, tipo: 'pago-confirmado', datos: { referencia: 'pago-1' } });
bandeja.encolar({ clave: 'aviso-pago-1', usuario: visitante, tipo: 'pago-confirmado', datos: { referencia: 'pago-1' } });
await bandeja.procesar(); await bandeja.procesar();

// Costo por cliente: un listener que reescribe en cada cambio dispara el costo sobre el tope.
const precios = declararPrecios({ moneda: 'USD', precios: {
  lecturas: { centimosPorMillon: 6, unidad: 'lectura', fuente: 'precio publicado (supuesto didáctico)', fecha: '2026-12-01', supuesto: true },
  escrituras: { centimosPorMillon: 18, unidad: 'escritura', fuente: 'precio publicado (supuesto didáctico)', fecha: '2026-12-01', supuesto: true } } });
const consumoTienda = { lecturas: 300_000, escrituras: 40_000 };
const costoSano = costoPorPlan(precios, { basico: { precioCentimos: 1500, topeCentimosPorCliente: 300, consumoPorCliente: consumoTienda } });
const costoRoto = costoPorPlan(precios, { basico: { precioCentimos: 1500, topeCentimosPorCliente: 300,
  consumoPorCliente: conDefecto(consumoTienda, { recurso: 'escrituras', factor: 1000, causa: 'listener que reescribe en cada cambio' }) } });

const ver = m => ({ ...m, texto: formatear(m) });
console.log(JSON.stringify({
  kind: 'negocio-c11',
  aviso: 'Cifras didácticas; proveedor simulado; no es asesoría financiera ni fiscal.',
  dinero: {
    visita: ver(visita), conDescuento: ver(descuentoEstudiante),
    porGuia: guias.map(ver), enColones: { ...ver(enColones.monto), tasa: enColones.tasa },
  },
  pagos: { resultados, avisoFalsificado, estado: pagos.estado('p-1').estado, incidentes: pagos.incidentes(), saldo: ver(libro.saldo('cobros-con-tarjeta').USD) },
  conciliacion,
  migracion: { huellaPlan: plan.huellaPlan.slice(0, 12), simulacro, pasos, conciliacion: migrador.conciliar(plan), activacion,
    mapaSur: tienda.existencias('reserva-sur', 'mapa'), norteSigueEnLegado: !tienda.activada('reserva-norte') },
  trabajos: { resultados: cola.resultados(), trabajadorLento: tarde, sobreventa, pasada, cuposLibres: cupos.disponibles('colibries-06h'),
    hoy: { utc: new Date(ahora).toISOString().slice(0, 10), costaRica: hoyEn('America/Costa_Rica', ahora) } },
  proveedor: { estado: contrato.estado, secretoDirecto, sinteticaComoCertificado, llamadas, circuito: clienteProveedor.circuito().estado,
    registro: clienteProveedor.registro() },
  salida: { intentoListo, decision: decisionSalida.decision, permitida: decisionSalida.permitida, motivos: decisionSalida.motivos,
    restricciones: decisionSalida.restricciones, incidente: bitacora.ver(incidente).prioridad },
  notificaciones: { correosEnviados, registro: bandeja.registro('aviso-pago-1') },
  costo: { sano: costoSano[0].costoPorCliente, conDefecto: costoRoto[0].costoPorCliente, alertas: alertas(costoRoto), supuestos: costoSano[0].supuestos },
}, null, 2));
