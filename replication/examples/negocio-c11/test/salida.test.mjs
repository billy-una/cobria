// Prueba. ENG-020: puertas con evidencia, aceptación por persona y escenario, decisión que
// no supera su evidencia, acompañamiento con puntos de control, incidentes y soporte.
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearPuertas, avanzarPuerta, registrarAceptacion, resumenAceptacion, decidirSalida,
  crearAcompanamiento, clasificarIncidente, crearBitacora, abrirCaso, GUIA_POR_SINTOMA } from '../salida.mjs';

const codigo = code => e => e.code === code;
const doc = { tipo: 'documento', referencia: 'manuales/41', fecha: '2026-12-01' };
const staging = { tipo: 'prueba', ambiente: 'staging', referencia: 'staging/pagos-001', fecha: '2026-12-05' };
const llevarAStaging = p => avanzarPuerta(avanzarPuerta(p, 'documentada', doc), 'probada-staging', staging);
const escenarios = [
  { id: 'reservar-visita', roles: ['guia', 'recepcion'] },
  { id: 'vender-en-tienda', roles: ['cajero'] },
  { id: 'informe-diario', roles: ['administracion'], critico: false },
];
const aprobar = (escenario, rol, persona = `p-${rol}`) => registrarAceptacion(escenarios, { persona, rol, escenario, resultado: 'aprobado', fecha: '2026-12-10' });
const firma = { decide: 'responsable-producto', fecha: '2026-12-12' };

test('una puerta avanza en orden y cada paso exige su evidencia', () => {
  const [p] = crearPuertas([{ id: 'respaldo', nombre: 'Respaldo restaurado', responsable: 'operaciones' }]);
  assert.throws(() => avanzarPuerta(p, 'probada-staging', staging), codigo('GATE_STATE_SKIP'));
  assert.throws(() => avanzarPuerta(p, 'documentada', { tipo: 'documento' }), codigo('GATE_EVIDENCE_REQUIRED'));
  const s = llevarAStaging(p);
  assert.equal(s.estado, 'probada-staging');
  assert.equal(s.evidencias.length, 2);
  assert.throws(() => avanzarPuerta(s, 'en-produccion', { ...staging, tipo: 'verificacion' }), codigo('GATE_EVIDENCE_REQUIRED'));
  assert.throws(() => avanzarPuerta(s, 'en-produccion', { tipo: 'verificacion', ambiente: 'produccion', referencia: 'x', fecha: 'y', sintetica: true }),
    codigo('GATE_SYNTHETIC_EVIDENCE'));
  assert.throws(() => crearPuertas([{ id: 'a', nombre: 'A' }]), codigo('GATE_FIELDS_REQUIRED'));
});

test('la aceptación se registra por persona, rol y escenario', () => {
  assert.throws(() => registrarAceptacion(escenarios, { persona: 'p1', rol: 'cajero', escenario: 'reservar-visita', resultado: 'aprobado', fecha: 'f' }),
    codigo('ACCEPTANCE_ROLE_UNEXPECTED'));
  assert.throws(() => registrarAceptacion(escenarios, { persona: 'p1', rol: 'cajero', escenario: 'vender-en-tienda', resultado: 'rechazado', fecha: 'f' }),
    codigo('ACCEPTANCE_NOTES_REQUIRED'));
  assert.throws(() => registrarAceptacion(escenarios, { persona: 'p1', rol: 'cajero', escenario: 'otro', resultado: 'aprobado', fecha: 'f' }),
    codigo('ACCEPTANCE_SCENARIO_UNKNOWN'));
  const resumen = resumenAceptacion(escenarios, [aprobar('reservar-visita', 'guia')]);
  assert.deepEqual(resumen[0].faltan, ['recepcion']);
  assert.equal(resumen[0].estado, 'pendiente');
});

test('caso adverso: la decisión no supera su evidencia', () => {
  const puertas = crearPuertas([{ id: 'respaldo', nombre: 'Respaldo', responsable: 'operaciones' },
    { id: 'manual-usuario', nombre: 'Manual de usuario', responsable: 'soporte', critica: false }]);
  const aceptacion = resumenAceptacion(escenarios, [aprobar('reservar-visita', 'guia'), aprobar('reservar-visita', 'recepcion')]);
  // Puerta crítica sin probar y un escenario crítico pendiente: solo cabe no salir.
  assert.throws(() => decidirSalida({ puertas, aceptacion, propuesta: 'listo', ...firma }),
    e => e.code === 'DECISION_EXCEEDS_EVIDENCE' && e.permitida === 'no-salir');
  assert.equal(decidirSalida({ puertas, aceptacion, propuesta: 'no-salir', ...firma }).permitida, 'no-salir');
  // Con la puerta crítica probada y todo aceptado salvo lo no crítico: salir con restricciones escritas.
  const casi = [llevarAStaging(puertas[0]), puertas[1]];
  const aceptada = resumenAceptacion(escenarios, [aprobar('reservar-visita', 'guia'), aprobar('reservar-visita', 'recepcion'), aprobar('vender-en-tienda', 'cajero')]);
  assert.throws(() => decidirSalida({ puertas: casi, aceptacion: aceptada, propuesta: 'listo', ...firma }), codigo('DECISION_EXCEEDS_EVIDENCE'));
  assert.throws(() => decidirSalida({ puertas: casi, aceptacion: aceptada, propuesta: 'salir-con-restricciones', ...firma }),
    codigo('DECISION_RESTRICTIONS_REQUIRED'));
  const d = decidirSalida({ puertas: casi, aceptacion: aceptada, propuesta: 'salir-con-restricciones', ...firma,
    restricciones: ['El informe diario se revisa a mano la primera semana'] });
  assert.equal(d.decision, 'salir-con-restricciones');
  assert.ok(d.motivos.some(m => m.includes('manual-usuario')));
});

test('un bloqueo se declara interno o externo y manda sobre lo demás', () => {
  const puertas = crearPuertas([{ id: 'respaldo', nombre: 'Respaldo', responsable: 'operaciones' }]).map(llevarAStaging);
  const todas = resumenAceptacion(escenarios, ['guia', 'recepcion'].map(r => aprobar('reservar-visita', r))
    .concat(aprobar('vender-en-tienda', 'cajero'), aprobar('informe-diario', 'administracion')));
  assert.equal(decidirSalida({ puertas, aceptacion: todas, propuesta: 'listo', ...firma }).decision, 'listo');
  const externo = decidirSalida({ puertas, aceptacion: todas, propuesta: 'bloqueado-externo', ...firma,
    bloqueos: [{ tipo: 'externo', descripcion: 'El proveedor de pagos no certificó la integración' }] });
  assert.equal(externo.permitida, 'bloqueado-externo');
  assert.throws(() => decidirSalida({ puertas, aceptacion: todas, propuesta: 'listo', ...firma,
    bloqueos: [{ tipo: 'interno', descripcion: 'Falta capacitar a recepción' }] }), codigo('DECISION_EXCEEDS_EVIDENCE'));
  assert.throws(() => decidirSalida({ puertas, aceptacion: todas, propuesta: 'casi', ...firma }), codigo('DECISION_STATE_UNKNOWN'));
});

test('el acompañamiento muestra los puntos vencidos sin revisar', () => {
  let ahora = Date.UTC(2026, 11, 15, 8);
  const a = crearAcompanamiento({ salidaEn: ahora, reloj: () => ahora });
  assert.throws(() => a.revisar('1h', { quien: 'operaciones' }), codigo('CHECKPOINT_TOO_EARLY'));
  ahora += 25 * 3_600_000;
  assert.deepEqual(a.pendientes(), ['1h', '24h']);
  a.revisar('1h', { quien: 'operaciones', hallazgos: ['Sin errores en la cola'] });
  assert.deepEqual(a.pendientes(), ['24h']);
  assert.throws(() => a.revisar('24h', {}), codigo('CHECKPOINT_REVIEWER_REQUIRED'));
});

test('un incidente se prioriza por impacto y no se cierra sin causa, decisión y prueba', () => {
  assert.equal(clasificarIncidente(GUIA_POR_SINTOMA[0].impacto), 'P0');
  assert.equal(clasificarIncidente({ funcionPrincipalCaida: true }), 'P1');
  assert.equal(clasificarIncidente({ funcionPrincipalCaida: true, hayAlternativa: true }), 'P2');
  assert.equal(clasificarIncidente({}), 'P3');
  const b = crearBitacora({ reloj: () => 0 });
  const id = b.abrir({ sintoma: 'venta cobrada sin confirmación', errorObservable: 'Pago capturado sin pedido', impacto: { dineroODatosIncorrectos: true } });
  assert.equal(b.ver(id).prioridad, 'P0');
  assert.throws(() => b.cerrar(id, { causa: 'Aviso fuera de orden' }), e => e.code === 'INCIDENT_CLOSE_INCOMPLETE' && e.faltan.join() === 'decision,prueba');
  b.cerrar(id, { causa: 'Aviso fuera de orden', decision: 'Encolar avisos tempranos', prueba: 'test/pagos.test.mjs' });
  assert.equal(b.ver(id).estado, 'cerrado');
});

test('soporte pide los datos mínimos y nunca una contraseña ni un código', () => {
  const caso = { rol: 'recepcion', queEsperaba: 'Ver la reserva', quePaso: 'Pantalla en blanco', cuando: '2026-12-15 09:10', donde: '/reservas' };
  assert.equal(abrirCaso(caso).rol, 'recepcion');
  assert.throws(() => abrirCaso({ ...caso, contrasena: 'x' }), codigo('SUPPORT_SECRET_REQUESTED'));
  assert.throws(() => abrirCaso({ ...caso, codigoVerificacion: '123456' }), codigo('SUPPORT_SECRET_REQUESTED'));
  assert.throws(() => abrirCaso({ rol: 'recepcion' }), e => e.code === 'SUPPORT_FIELDS_REQUIRED' && e.faltan.length === 4);
});
