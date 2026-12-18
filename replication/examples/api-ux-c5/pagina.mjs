// Página del taller C5, armada por el servidor. Sin JavaScript se puede registrar una
// observación: el formulario se envía a /formulario. Con JavaScript, app.js agrega la
// consulta y muestra los resultados sin recargar.
import { campoHtml, escapar, paginaHtml, resumenHtml } from './formulario-html.mjs';

export const CAMPOS = Object.freeze([
  { id: 'sesion', nombre: 'sesion', etiqueta: 'Sesión DEMO temporal de la terminal', secreto: true,
    atributos: { type: 'password', required: true, autocomplete: 'off', spellcheck: 'false' } },
  { id: 'id', nombre: 'id', etiqueta: 'Identificador', valor: 'obs-c5-01', atributos: { required: true, maxlength: 80 } },
  { id: 'ambito', nombre: 'ambito', etiqueta: 'Ámbito autorizado', valor: 'reserva-sur', atributos: { required: true } },
  { id: 'especie', nombre: 'especie', etiqueta: 'Especie', valor: 'colibri', atributos: { required: true } },
  { id: 'cantidad', nombre: 'cantidad', etiqueta: 'Cantidad observada', valor: '3',
    atributos: { type: 'number', min: 1, max: 10000, step: 1, required: true } },
  { id: 'fecha', nombre: 'observadaEn', etiqueta: 'Fecha y hora UTC', valor: '2026-10-18T12:00:00Z',
    ayuda: 'Ejemplo: 2026-10-18T12:00:00Z. La Z indica UTC.', atributos: { required: true } },
]);

export function pagina({ valores = {}, errores = [], estado = 'Listo para comenzar.', clave }) {
  const campos = CAMPOS.map(c => campoHtml(c, { valores, errores })).join('');
  const cuerpo = '<p class="eyebrow">COBRIA · Taller local</p><h1>El cuaderno de la reserva</h1>'
    + '<p>Registre una observación ficticia. El servidor decide si su sesión puede hacerlo.</p>'
    + '<aside id="privacidad">Solo aprendizaje: no escriba nombres de personas, ubicaciones sensibles ni credenciales reales. Todo se pierde al cerrar. La sesión se conserva únicamente en este campo mientras la página esté abierta.</aside>'
    + resumenHtml(errores, CAMPOS)
    + '<form id="registro" action="/formulario" method="post" aria-describedby="privacidad">'
    + `<input type="hidden" name="clave" value="${escapar(clave)}">${campos}`
    + '<button id="guardar" type="submit">Guardar observación</button>'
    // La consulta necesita JavaScript (la sesión no viaja en la URL); sin él, no se muestra.
    + '<button id="listar" type="button" hidden>Consultar observaciones</button></form>'
    + `<p id="estado" role="status" aria-live="polite" tabindex="-1">${escapar(estado)}</p>`
    + '<pre id="resultado" aria-label="Resultado de la consulta"></pre>';
  return paginaHtml({ titulo: 'Registrar una observación · Taller COBRIA', cuerpo, hayErrores: errores.length > 0 });
}
