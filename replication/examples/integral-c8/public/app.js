// Mejora progresiva: sin este archivo, «Guardar en disco» se envía a /formulario y funciona.
// Con él aparecen las consultas y los errores se muestran junto al campo sin recargar.
import {vistaConflicto} from '/conflicto-cliente.js';
const form=document.querySelector('#registro'),estado=document.querySelector('#estado'),resultado=document.querySelector('#resultado'),resumen=document.querySelector('#errores');
const valor=id=>document.getElementById(id).value;
const botones=[...document.querySelectorAll('button')];
document.querySelector('#consultas').hidden=false;
let operacion;
const conflicto=vistaConflicto(form);
function limpiarErrores(){
  resumen.hidden=true;resumen.querySelector('ul').replaceChildren();
  for(const input of form.querySelectorAll('[aria-invalid]')){
    input.removeAttribute('aria-invalid');const error=document.getElementById(`${input.id}-error`);error.hidden=true;error.textContent='';
    const resto=(input.getAttribute('aria-describedby')??'').split(' ').filter(id=>id && id!==error.id);
    if(resto.length)input.setAttribute('aria-describedby',resto.join(' '));else input.removeAttribute('aria-describedby');
  }
}
function mostrarErrores(errores){
  for(const {field,detail} of errores){
    const input=form.querySelector(`[name="${CSS.escape(field)}"]`);if(!input)continue;
    const error=document.getElementById(`${input.id}-error`);error.textContent=detail;error.hidden=false;
    input.setAttribute('aria-invalid','true');input.setAttribute('aria-describedby',[input.getAttribute('aria-describedby'),error.id].filter(Boolean).join(' '));
    const enlace=document.createElement('a');enlace.href=`#${input.id}`;enlace.textContent=`${document.querySelector(`label[for="${input.id}"]`).textContent}: ${detail}`;
    const item=document.createElement('li');item.append(enlace);resumen.querySelector('ul').append(item);
  }
  const n=resumen.querySelectorAll('li').length;
  resumen.querySelector('h2').textContent=n===1?'Hay que corregir un campo':`Hay que corregir ${n} campos`;resumen.hidden=n===0;if(n)resumen.focus();
}
// Un campo vacío no es cero: si no es un entero, se envía tal cual y el servidor lo marca.
const entero = texto => (/^-?\d{1,15}$/.test(texto.trim()) ? Number(texto) : texto);
// Un proxy puede responder un error en HTML: se informa el código, no «sin conexión».
async function leerRespuesta(r) {
  if ((r.headers.get('content-type') ?? '').includes('json')) return r.json();
  return {detail: `El servidor respondió un error inesperado (código ${r.status}). Reintente más tarde.`};
}
async function ejecutar(accion){
  botones.forEach(b=>{b.disabled=true;});form.setAttribute('aria-busy','true');limpiarErrores();estado.textContent='Procesando…';resultado.textContent='';
  try{
    const cuerpo={id:valor('id'),ambito:valor('ambito'),especie:valor('especie'),cantidad:entero(valor('cantidad')),revision:entero(valor('revision')),observadaEn:valor('fecha')};
    const firma=JSON.stringify(cuerpo);if(!operacion || operacion.firma!==firma)operacion={firma,clave:crypto.randomUUID()};
    const headers={authorization:`Bearer ${valor('sesion')}`};let url,options={headers,signal:AbortSignal.timeout(10000)};
    if(accion==='guardar'){url='/api/observaciones';options={...options,method:'POST',headers:{...headers,'content-type':'application/json','idempotency-key':operacion.clave},body:firma};}
    else {const endpoint={listar:'observaciones',resumen:'resumen',evidencia:'evidencia',respaldo:'respaldo'}[accion];const query=new URLSearchParams({ambito:valor('ambito')});if(accion==='evidencia')query.set('consulta',valor('consulta'));url=`/api/${endpoint}?${query}`;}
    const r=await fetch(url,options),data=await leerRespuesta(r);
    if(!r.ok){
      if(accion==='guardar' && data.comparacion){mostrarErrores(data.errors);estado.textContent=data.detail;conflicto.mostrar(data);return;}
      if(data.errors?.length){estado.textContent='Revise los campos marcados.';mostrarErrores(data.errors);return;}
      estado.textContent=data.detail ?? 'No se completó la operación.';estado.focus();return;
    }
    if(accion==='guardar')conflicto.limpiar();
    estado.textContent=accion==='guardar'?'Observación confirmada en disco.':accion==='evidencia' && data.estado==='abstencion'?'No hay evidencia suficiente.':'Operación completada.';
    resultado.textContent=JSON.stringify(data,null,2);
  }catch{estado.textContent='No se pudo conectar. Conserve la misma entrada y reintente.';estado.focus();}
  finally{botones.forEach(b=>{b.disabled=false;});form.removeAttribute('aria-busy');}
}
form.addEventListener('submit',e=>{e.preventDefault();void ejecutar('guardar');});
for(const accion of ['listar','resumen','evidencia','respaldo'])document.getElementById(accion).addEventListener('click',()=>{void ejecutar(accion);});
