import { Observacion } from '../src/domain/observacion.mjs';
const entrada = {
  id: 'obs-taller-001', ambito: 'reserva-sur', especie: 'colibri',
  cantidad: 3, revision: 1, observadaEn: '2026-10-19T12:00:00Z'
};
try {
  const observacion = new Observacion(entrada);
  console.log(`Observación válida: ${observacion.id}; cantidad: ${observacion.cantidad}`);
} catch (error) {
  console.log(`Observación rechazada: ${error.codigo}`);
  process.exitCode = 1;
}
