/**
 * Enlaces a las seis lecturas en HTML (libro, cuaderno, anexo, artículo, maestro
 * y especificación) con el estado de etiquetado de cada PDF.
 * Datos: public/lecturas/manifest.json, generado por editorial/ep9/reader_html.py.
 */
import readings from '../public/lecturas/manifest.json';

const titles:Record<string,string>={libro:'Libro',cuaderno:'Cuaderno de trabajo',anexo:'Anexo técnico',articulo:'Artículo científico',maestro:'Documento maestro',especificacion:'Especificación candidata'};
export function ReadingFormats(){return <section className="prose" id="formatos-lectura"><h2>Lee sin depender del PDF</h2><p>Las seis lecturas HTML conservan el texto de sus fuentes editoriales, ofrecen índice, navegación de teclado, tablas desplazables y recursos locales. Las versiones científicas incluyen MathML y diagramas con transcripción textual.</p><ul>{readings.items.map(row=><li key={row.id}><a href={row.href}>{titles[row.id]} en HTML</a>. PDF {row.pdfTagged?'con etiquetas estructurales':'sin etiquetado estructural'}; sin certificación PDF/UA.</li>)}</ul><h3>Qué queda por comprobar</h3><p>Las comprobaciones de texto, estructura y teclado no certifican accesibilidad integral. El orden de lectura con lector de pantalla, la pronunciación de fórmulas y la comprensión con personas siguen pendientes. La copia ciega de revisión no se distribuye junto a la identidad del autor.</p><p><a href="/lecturas/manifest.json">Consultar procedencia y huellas de las lecturas</a>.</p></section>}
