// ANTES: el asistente tiene acceso directo y ejecuta lo que decide.
export const senderos = { 'los-monos': 'abierto' };

export function herramientaCerrar(sendero) {
  senderos[sendero] = 'cerrado';      // sin permiso, sin evidencia, sin una persona que apruebe
  return 'hecho';
}
