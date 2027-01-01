/**
 * «Elige tu entrada»: dos índices de enlaces, por nivel de partida y por
 * problema que resolver. Los textos salen de
 * editorial/ecosistema-15-16/entry-points.json.
 */
import entries from '../../editorial/ecosistema-15-16/entry-points.json';

export function EntryPoints(){
  return <section className="entry-points" aria-labelledby="entradas-por-necesidad">
    <h2 id="entradas-por-necesidad">No hace falta leerlo todo para resolver tu siguiente problema.</h2>
    <div className="entradas">
      <div><h3>Según tu punto de partida</h3><ul className="renglones">{entries.levels.map(item=><li key={item.href}><a href={item.href}><strong>{item.title}</strong><span>{item.description}</span></a></li>)}</ul></div>
      <div><h3>Según lo que necesitas resolver</h3><ul className="renglones">{entries.problems.map(item=><li key={item.href}><a href={item.href}><strong>{item.title}</strong><span>{item.description}</span></a></li>)}</ul></div>
    </div>
    <p>¿Buscas un término concreto? <a href="/explorar">Buscar en lecciones, patrones y talleres</a>.</p>
  </section>;
}
