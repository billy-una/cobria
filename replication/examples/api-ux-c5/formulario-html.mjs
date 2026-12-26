// Piezas HTML del formulario que el servidor arma. El formulario funciona sin JavaScript
// (mejora progresiva): el navegador lo envía a /formulario y el servidor responde la misma
// página con lo escrito, los errores junto a cada campo y un resumen enlazado arriba. Si hay
// JavaScript, app.js intercepta el envío y muestra los mismos errores sin recargar.
// Todo texto del usuario pasa por `escapar`. La sesión nunca se vuelve a escribir en la página.

export const escapar = valor => String(valor ?? '')
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;').replaceAll("'", '&#39;');

const atributos = attrs => Object.entries(attrs ?? {})
  .filter(([, v]) => v !== false && v !== undefined && v !== null)
  .map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${escapar(v)}"`)).join('');

/** Un campo con etiqueta, ayuda opcional y su espacio de error. `campo.nombre` es el nombre
 *  del dato en la API; `campo.id` es el del elemento en la página. */
export function campoHtml(campo, { valores = {}, errores = [] } = {}) {
  const error = errores.find(e => e.field === campo.nombre);
  const describe = [campo.ayuda && `${campo.id}-ayuda`, error && `${campo.id}-error`].filter(Boolean).join(' ');
  const valor = campo.secreto ? '' : (valores[campo.nombre] ?? campo.valor ?? '');
  return `<label for="${campo.id}">${escapar(campo.etiqueta)}</label>`
    + `<input id="${campo.id}" name="${campo.nombre}"${atributos(campo.atributos)} value="${escapar(valor)}"`
    + `${describe ? ` aria-describedby="${describe}"` : ''}${error ? ' aria-invalid="true"' : ''}>`
    + (campo.ayuda ? `<small id="${campo.id}-ayuda">${escapar(campo.ayuda)}</small>` : '')
    + `<p class="error-campo" id="${campo.id}-error"${error ? '' : ' hidden'}>${escapar(error?.detail ?? '')}</p>`;
}

/** Resumen de errores con enlaces a cada campo. Vacío y oculto si no hay errores. */
export function resumenHtml(errores = [], campos = []) {
  const items = errores.map(e => {
    const campo = campos.find(c => c.nombre === e.field);
    return `<li>${campo ? `<a href="#${campo.id}">${escapar(campo.etiqueta)}: ${escapar(e.detail)}</a>` : escapar(e.detail)}</li>`;
  }).join('');
  return `<div id="errores" class="resumen-errores" tabindex="-1"${errores.length ? '' : ' hidden'}>`
    + `<h2>Hay que corregir ${errores.length === 1 ? 'un campo' : `${errores.length} campos`}</h2><ul>${items}</ul></div>`;
}

/** Página completa. `titulo` lleva el prefijo «Error:» cuando hay errores, para que el lector
 *  de pantalla lo anuncie al cargar. */
export function paginaHtml({ titulo, cuerpo, hayErrores = false }) {
  return '<!doctype html><html lang="es"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width,initial-scale=1">'
    + `<title>${hayErrores ? 'Error: ' : ''}${escapar(titulo)}</title>`
    + '<link rel="stylesheet" href="/style.css"><script type="module" src="/app.js"></script></head>'
    + `<body><main>${cuerpo}</main></body></html>`;
}
