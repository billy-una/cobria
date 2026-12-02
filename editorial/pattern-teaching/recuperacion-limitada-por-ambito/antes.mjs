// ANTES: el asistente busca los fragmentos más parecidos en TODO el corpus y filtra después.
export function recuperar(pregunta, corpus, parecido) {
  return corpus
    .map(doc => ({ ...doc, puntaje: parecido(pregunta, doc.texto) }))
    .sort((a, b) => b.puntaje - a.puntaje)
    .slice(0, 1);                       // el mejor puede ser de otra estación
}
