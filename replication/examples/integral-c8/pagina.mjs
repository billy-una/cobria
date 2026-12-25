// Página del taller C8, armada por el servidor compartido de C5. Sin JavaScript se puede
// guardar en disco; las consultas (lista, proyección, evidencia y copia) necesitan JavaScript
// porque la sesión no viaja en la URL, así que sin él no se muestran.
import { campoHtml, escapar, paginaHtml, resumenHtml } from '../api-ux-c5/formulario-html.mjs';
import { seccionConflictoHtml } from '../api-ux-c5/conflicto.mjs';

export const CAMPOS = Object.freeze([
  { id: 'sesion', nombre: 'sesion', etiqueta: 'Sesión DEMO temporal de la terminal', secreto: true,
    atributos: { type: 'password', required: true, autocomplete: 'off', spellcheck: 'false' } },
  { id: 'id', nombre: 'id', etiqueta: 'Identificador', valor: 'obs-c8-01', atributos: { required: true, maxlength: 80 } },
  { id: 'ambito', nombre: 'ambito', etiqueta: 'Ámbito autorizado', valor: 'reserva-sur', atributos: { required: true } },
  { id: 'especie', nombre: 'especie', etiqueta: 'Código del catálogo aves-c8-v1', valor: 'colibri',
    ayuda: 'Admitidos: colibri, tucan y rana.', atributos: { required: true, list: 'especies' } },
  { id: 'cantidad', nombre: 'cantidad', etiqueta: 'Cantidad observada', valor: '3',
    atributos: { type: 'number', min: 1, max: 10000, step: 1, required: true } },
  { id: 'revision', nombre: 'revision', etiqueta: 'Revisión del hecho', valor: '1',
    atributos: { type: 'number', min: 1, step: 1, required: true } },
  { id: 'fecha', nombre: 'observadaEn', etiqueta: 'Fecha y hora UTC', valor: '2026-10-18T12:00:00Z', atributos: { required: true } },
]);

export function pagina({ valores = {}, errores = [], estado = 'Listo para comenzar.', clave, conflicto = '' }) {
  const campos = CAMPOS.map(c => campoHtml(c, { valores, errores })).join('');
  const cuerpo = '<p class="eyebrow">COBRIA · Aplicación integral local</p><h1>El cuaderno que permanece</h1>'
    + '<p>Interfaz → HTTP → caso de uso → PouchDB en disco. La proyección y el registro de operación se confirman junto al hecho.</p>'
    + '<aside id="privacidad">Solo datos ficticios. No introduzca personas, ubicaciones sensibles ni credenciales reales. Los documentos quedan en disco al cerrar; la sesión DEMO temporal no se conserva en el navegador.</aside>'
    + (conflicto ? seccionConflictoHtml(conflicto) : '')
    + resumenHtml(errores, CAMPOS)
    + '<form id="registro" action="/formulario" method="post" aria-describedby="privacidad">'
    + `<input type="hidden" name="clave" value="${escapar(clave)}">${campos}`
    + '<datalist id="especies"><option value="colibri"><option value="tucan"><option value="rana"></datalist>'
    + '<button id="guardar" type="submit">Guardar en disco</button>'
    + '<div id="consultas" hidden><div class="acciones"><button id="listar" type="button">Consultar documentos</button>'
    + '<button id="resumen" type="button">Ver proyección</button></div>'
    + '<label for="consulta">Consulta de evidencia</label><input id="consulta" value="colibri" maxlength="200">'
    + '<button id="evidencia" type="button">Buscar con procedencia</button>'
    + '<button id="respaldo" type="button">Preparar copia verificable</button></div></form>'
    + `<p id="estado" role="status" aria-live="polite" tabindex="-1">${escapar(estado)}</p>`
    + '<pre id="resultado" aria-label="Resultado de la operación"></pre>';
  return paginaHtml({ titulo: 'Reserva documental · COBRIA C8', cuerpo, hayErrores: errores.length > 0 || Boolean(conflicto) });
}
