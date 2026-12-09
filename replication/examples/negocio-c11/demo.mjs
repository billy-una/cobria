// Recorrido del taller: la tienda y las visitas guiadas de la reserva natural del
// proyecto integrador. Lee montos, reparte el pago de una visita entre la guía principal y dos asistentes,
// convierte dólares a colones con un tipo de cambio que declara su procedencia, registra
// cobros en un libro que solo se anexa, sigue un pago con avisos repetidos y fuera de
// orden, y lo concilia con el corte de un proveedor simulado.
// No usa red ni escribe archivos. Uso: npm start --prefix replication/examples/negocio-c11
import { crearMonto, desdeTexto, multiplicar, convertir, repartir, formatear, crearLibro } from './dinero.mjs';
import { crearPagos } from './pagos.mjs';

// Todas las cifras son didácticas; el tipo de cambio no es una cotización real.
const visita = desdeTexto('45.00', 'USD');
const descuentoEstudiante = multiplicar(visita, '0.85');
// La guía principal recibe doble parte; el céntimo que sobra no se pierde.
const guias = repartir(descuentoEstudiante, [2, 1, 1]);
const enColones = convertir(descuentoEstudiante, { a: 'CRC', tasa: '512.35', fuente: 'tasa didáctica del taller', fecha: '2026-12-08' });

const libro = crearLibro();
const pagos = crearPagos({ libro });
pagos.crearIntencion({ id: 'p-1', referencia: 'VIS-0042', monto: descuentoEstudiante });
const avisos = [
  { eventoId: 'ev-2', pagoId: 'p-1', tipo: 'capturado', monto: descuentoEstudiante }, // llega antes que la autorización
  { eventoId: 'ev-1', pagoId: 'p-1', tipo: 'autorizado', monto: descuentoEstudiante },
  { eventoId: 'ev-1', pagoId: 'p-1', tipo: 'autorizado', monto: descuentoEstudiante }, // repetido
  { eventoId: 'ev-3', pagoId: 'p-1', tipo: 'reembolsado', monto: desdeTexto('10.00', 'USD') },
  { eventoId: 'ev-4', pagoId: 'p-1', tipo: 'reembolsado', monto: desdeTexto('40.00', 'USD') }, // excede lo capturado
];
const resultados = avisos.map(a => ({ eventoId: a.eventoId, ...pagos.registrarEvento(a) }));
const conciliacion = pagos.conciliar([
  { referencia: 'VIS-0042', tipo: 'captura', monto: descuentoEstudiante },
  { referencia: 'VIS-0042', tipo: 'reembolso', monto: crearMonto(900, 'USD') },
]);

const ver = m => ({ ...m, texto: formatear(m) });
console.log(JSON.stringify({
  kind: 'negocio-c11',
  aviso: 'Cifras didácticas; proveedor simulado; no es asesoría financiera ni fiscal.',
  dinero: {
    visita: ver(visita), conDescuento: ver(descuentoEstudiante),
    porGuia: guias.map(ver), enColones: { ...ver(enColones.monto), tasa: enColones.tasa },
  },
  pagos: { resultados, estado: pagos.estado('p-1').estado, incidentes: pagos.incidentes(), saldo: ver(libro.saldo('cobros-con-tarjeta').USD) },
  conciliacion,
}, null, 2));
