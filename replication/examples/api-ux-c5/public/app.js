// Mejora progresiva: sin este archivo el formulario se envía a /formulario y funciona igual.
// Con él, la página no se recarga, se puede consultar y los errores se muestran en el acto.
import { vistaConflicto } from '/conflicto-cliente.js';
const form = document.querySelector('#registro');
const conflicto = vistaConflicto(form);
const estado = document.querySelector('#estado');
const resultado = document.querySelector('#resultado');
const resumen = document.querySelector('#errores');
const campo = id => document.getElementById(id).value;
const botones = [...document.querySelectorAll('button')];
document.querySelector('#listar').hidden = false;
let operacion; // Conserva clave al reintentar la misma entrada; cambia al editarla.

function limpiarErrores() {
  resumen.hidden = true; resumen.querySelector('ul').replaceChildren();
  for (const input of form.querySelectorAll('[aria-invalid]')) {
    input.removeAttribute('aria-invalid');
    const error = document.getElementById(`${input.id}-error`);
    error.hidden = true; error.textContent = '';
    const resto = (input.getAttribute('aria-describedby') ?? '').split(' ').filter(id => id && id !== error.id);
    if (resto.length) input.setAttribute('aria-describedby', resto.join(' ')); else input.removeAttribute('aria-describedby');
  }
}

// Marca cada campo con su error, junto al campo y en el resumen enlazado (manual 15).
function mostrarErrores(errores) {
  for (const { field, detail } of errores) {
    const input = form.querySelector(`[name="${CSS.escape(field)}"]`);
    if (!input) continue;
    const error = document.getElementById(`${input.id}-error`);
    error.textContent = detail; error.hidden = false;
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', [input.getAttribute('aria-describedby'), error.id].filter(Boolean).join(' '));
    const enlace = document.createElement('a');
    enlace.href = `#${input.id}`;
    enlace.textContent = `${document.querySelector(`label[for="${input.id}"]`).textContent}: ${detail}`;
    const item = document.createElement('li'); item.append(enlace);
    resumen.querySelector('ul').append(item);
  }
  const n = resumen.querySelectorAll('li').length;
  resumen.querySelector('h2').textContent = n === 1 ? 'Hay que corregir un campo' : `Hay que corregir ${n} campos`;
  resumen.hidden = n === 0;
  if (n) resumen.focus();
}

// Un campo vacío no es cero: si no es un entero, se envía tal cual y el servidor lo marca.
const entero = texto => (/^-?\d{1,15}$/.test(texto.trim()) ? Number(texto) : texto);
// Un proxy puede responder un error en HTML: se informa el código, no «sin conexión».
async function leerRespuesta(r) {
  if ((r.headers.get('content-type') ?? '').includes('json')) return r.json();
  return {detail: `El servidor respondió un error inesperado (código ${r.status}). Reintente más tarde.`};
}
async function ejecutar(escritura) {
  botones.forEach(b => { b.disabled = true; });
  form.setAttribute('aria-busy','true');
  limpiarErrores();
  estado.textContent = escritura ? 'Guardando observación…' : 'Consultando observaciones…';
  resultado.textContent = '';
  const headers = {authorization:`Bearer ${campo('sesion')}`};
  try {
    const cuerpo = {id:campo('id'),ambito:campo('ambito'),especie:campo('especie'),cantidad:entero(campo('cantidad')),revision:entero(campo('revision')),observadaEn:campo('fecha')};
    const firma = JSON.stringify(cuerpo);
    if (!operacion || operacion.firma !== firma) operacion = {firma,clave:crypto.randomUUID()};
    const response = await fetch(escritura ? '/api/observaciones' : `/api/observaciones?${new URLSearchParams({ambito:campo('ambito'),limite:'20'})}`, {method:escritura?'POST':'GET',headers:escritura?{...headers,'content-type':'application/json','idempotency-key':operacion.clave}:headers,body:escritura?firma:undefined,signal:AbortSignal.timeout(6000)});
    const data = await leerRespuesta(response);
    if (!response.ok) {
      if (escritura && data.comparacion) { mostrarErrores(data.errors); estado.textContent = data.detail; conflicto.mostrar(data); return; }
      if (data.errors?.length) { estado.textContent = 'Revise los campos marcados.'; mostrarErrores(data.errors); return; }
      estado.textContent = data.detail ?? 'No se pudo completar la operación.'; estado.focus(); return;
    }
    if (escritura) conflicto.limpiar();
    estado.textContent = escritura ? 'Observación guardada.' : data.datos.length ? 'Consulta completada.' : 'No hay observaciones en este ámbito.';
    resultado.textContent = JSON.stringify(data,null,2); // Nunca interpreta datos como HTML.
  } catch { estado.textContent = 'No se pudo conectar. Revise que el taller siga abierto y reintente.'; estado.focus(); }
  finally { botones.forEach(b => { b.disabled = false; }); form.removeAttribute('aria-busy'); }
}
form.addEventListener('submit', event => { event.preventDefault(); void ejecutar(true); });
document.querySelector('#listar').addEventListener('click', () => { void ejecutar(false); });
