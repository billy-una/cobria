// ANTES: el significado de cada código está escrito dentro del programa.
const SIGNIFICADOS = {
  'AV-03': 'ave migratoria',      // en 2024 se reclasificó como «ave residente» y se editó aquí
};

export function describir(clave) {
  return SIGNIFICADOS[clave] ?? 'otro';   // un código desconocido se convierte en «otro» sin avisar
}
