// Bayes ingenuo para clasificar textos cortos: cuenta cuántas veces aparece cada palabra en
// cada clase y, para un texto nuevo, suma los logaritmos de esas frecuencias. «Ingenuo»
// porque supone que las palabras no dependen unas de otras, lo cual es falso y aun así
// funciona. El suavizado evita que una palabra nunca vista anule una clase entera.
export const palabras = texto => texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').match(/[a-zñ]+/g) ?? [];

export function entrenar(ejemplos, { suavizado = 1 } = {}) {
  const clases = new Map(), vocabulario = new Set();
  for (const { texto, clase } of ejemplos) {
    const c = clases.get(clase) ?? { documentos: 0, total: 0, cuentas: new Map() };
    c.documentos++;
    for (const p of palabras(texto)) { c.cuentas.set(p, (c.cuentas.get(p) ?? 0) + 1); c.total++; vocabulario.add(p); }
    clases.set(clase, c);
  }
  return { clases, vocabulario, suavizado, documentos: ejemplos.length };
}

/** Log-probabilidad de cada clase para el texto; se trabaja en logaritmos porque
 *  multiplicar muchas probabilidades pequeñas da cero en coma flotante. */
export function puntuar(modelo, texto) {
  const { clases, vocabulario, suavizado, documentos } = modelo;
  return Object.fromEntries([...clases].map(([clase, c]) => [clase,
    Math.log(c.documentos / documentos) + palabras(texto).reduce((s, p) =>
      s + Math.log(((c.cuentas.get(p) ?? 0) + suavizado) / (c.total + suavizado * vocabulario.size)), 0)]));
}

export function clasificar(modelo, texto) {
  return Object.entries(puntuar(modelo, texto)).sort((a, b) => b[1] - a[1])[0][0];
}
