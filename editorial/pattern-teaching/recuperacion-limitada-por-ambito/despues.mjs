// DESPUÉS: primero se limita al ámbito autorizado; solo después se busca por parecido.
export function recuperar(ambito, pregunta, corpus, parecido) {
  if (!ambito) throw new Error('SCOPE_REQUIRED');
  const autorizados = corpus.filter(doc => doc.ambito === ambito);      // antes de calcular parecido
  const candidatos = autorizados
    .map(doc => ({ doc, puntaje: parecido(pregunta, doc.texto) }))
    .filter(c => c.puntaje > 0)
    .sort((a, b) => b.puntaje - a.puntaje);
  if (candidatos.length === 0) throw new Error('EVIDENCE_INSUFFICIENT');   // se abstiene
  return Object.freeze({
    ambito,
    citas: candidatos.map(({ doc }) => ({ id: doc.id, revision: doc.revision }))   // fuente y versión
  });
}
