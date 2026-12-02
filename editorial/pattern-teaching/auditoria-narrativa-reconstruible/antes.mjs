// ANTES: cada sistema escribe líneas sueltas; nadie puede contar la historia completa.
const registro = [];

export function anotar(texto) {
  registro.push(texto);      // sin hora del hecho, sin responsable, sin revisión
}

export function historia() {
  return registro;           // en el orden en que llegaron las líneas
}
