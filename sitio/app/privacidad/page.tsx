// Ruta /privacidad: qué guarda el sitio en el navegador, qué no recoge, licencias y límites.
import Link from "next/link";
import { SiteFrame } from "../site-frame";
export const metadata={title:"Privacidad, licencia y alcance · COBRIA",description:"Qué guarda COBRIA en tu navegador, qué no recoge, bajo qué licencias puedes usar el material y sus límites."};

// Claves de localStorage que usa el sitio: [clave, para qué, cómo borrarla].
// Si se añade una clave nueva en el código, debe declararse también aquí.
const guardado: [string, string, string][] = [
  ["cobria.aprendizaje.v1", "Las lecciones que marcas como leídas en la guía.", "Botón «Borrar mis marcas» en la guía de inicio."],
  ["cobria-laboratorios-1.0", "Los laboratorios que marcas como hechos.", "Desmarcarlos en el laboratorio."],
];

export default function Page(){return <SiteFrame><div className="page-shell"><header><p className="eyebrow">Uso responsable</p><h1>Privacidad, licencia y alcance.</h1><p className="lead">Puedes leer todo COBRIA sin crear una cuenta ni dar tus datos.</p></header>
<article className="prose">
<section className="privacidad-resumen" aria-label="Resumen"><h2>En pocas palabras</h2><ul>
<li><strong>Sin cuentas ni formularios.</strong> No pedimos tu nombre ni tu correo.</li>
<li><strong>Sin anuncios ni rastreadores.</strong> No hay publicidad ni herramientas de seguimiento.</li>
<li><strong>Tus marcas se quedan en tu equipo.</strong> Solo si marcas una lección o un laboratorio, se guarda en tu navegador.</li>
<li><strong>Puedes reutilizar el material</strong> citando la fuente, según su licencia.</li>
</ul></section>
<section><h2>Marcas de lectura y laboratorios</h2><p>Cuando marcas una lección o un laboratorio, tu navegador lo guarda en su almacenamiento local. No se envía a ningún servidor, no se sincroniza entre dispositivos y no es una evaluación ni una certificación.</p>
<div className="privacidad-tabla"><table><thead><tr><th scope="col">Qué se guarda</th><th scope="col">Para qué</th><th scope="col">Cómo borrarlo</th></tr></thead><tbody>{guardado.map(([clave,para,borrar])=><tr key={clave}><td><code>{clave}</code></td><td>{para}</td><td>{borrar}</td></tr>)}</tbody></table></div>
<p>También puedes borrar todo desde la configuración de tu navegador («Borrar datos del sitio»). Si el almacenamiento está bloqueado, las marcas duran solo mientras la pestaña esté abierta.</p></section>
<section><h2>Búsquedas</h2><p>El <Link href="/explorar">buscador general</Link> y el del <Link href="/laboratorio">Laboratorio</Link> funcionan dentro de tu navegador: lo que escribes no sale de tu equipo.</p></section>
<section><h2>Lo que carga el sitio</h2><p>Las tipografías, imágenes y descargas se sirven desde el propio sitio; no se piden recursos a servicios de terceros. Como cualquier página publicada, el servicio de alojamiento puede registrar datos técnicos de cada conexión, como la dirección IP, según sus propias condiciones.</p></section>
<section><h2>Si escribes al autor</h2><p>Si envías un correo o llamas, tu mensaje lo gestiona el servicio que elijas. Solo se usa para responderte. Contacto: <a href="mailto:dev@bcordero.com">dev@bcordero.com</a>.</p></section>
<section><h2>Uso del material</h2><ul>
<li><strong>Textos y diagramas:</strong> Creative Commons Atribución 4.0 (CC BY 4.0). Puedes copiarlos y adaptarlos citando a COBRIA.</li>
<li><strong>Código de los ejemplos:</strong> Apache 2.0. Puedes usarlo en tus proyectos conservando el aviso de licencia.</li>
<li><strong>Tipografías:</strong> SIL Open Font License, incluida junto a cada archivo.</li>
</ul><p>Los ejemplos enseñan una idea; antes de llevarlos a un sistema real, revisa su seguridad, privacidad, rendimiento y las leyes que te apliquen.</p></section>
<section><h2>Límite</h2><p>COBRIA es una propuesta independiente; no es un estándar oficial, una certificación ni una garantía de éxito técnico o comercial.</p></section>
</article></div></SiteFrame>}
