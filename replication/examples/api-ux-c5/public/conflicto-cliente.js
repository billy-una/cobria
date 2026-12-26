// Conflicto de edición (409 con `comparacion`), compartido por los talleres C5 y C8: dibuja la
// misma tabla que la página sin JavaScript. Todo valor entra con textContent. Nada se guarda:
// la persona revisa y reenvía.
const crear = (etiqueta, texto, atributos = {}) => {
  const e = document.createElement(etiqueta); e.textContent = String(texto ?? '');
  for (const [k, v] of Object.entries(atributos)) e.setAttribute(k, v);
  return e;
};
export function vistaConflicto(form) {
  const seccion = document.querySelector('#conflicto');
  const zonaTabla = seccion.querySelector('.tabla-desplazable');
  const entrada = nombre => form.querySelector(`[name="${CSS.escape(nombre)}"]`);
  return {
    limpiar() { seccion.hidden = true; zonaTabla.replaceChildren(); },
    mostrar({ comparacion, propuesta }) {
      const tabla = crear('table', '', { class: 'conflicto' });
      const cabeza = document.createElement('thead'), titulos = document.createElement('tr'), cuerpo = document.createElement('tbody');
      for (const t of ['Campo', 'Al cargar', 'Su valor', 'Valor actual', 'Estado']) titulos.append(crear('th', t, { scope: 'col' }));
      cabeza.append(titulos);
      for (const c of comparacion.campos) {
        const input = entrada(c.field);
        const etiqueta = input ? document.querySelector(`label[for="${input.id}"]`).textContent : c.field;
        const fila = document.createElement('tr'), celda = document.createElement('td');
        if (c.estado === 'choque') fila.className = 'choque';
        celda.append(crear(c.estado === 'choque' ? 'strong' : 'span', c.estadoTexto));
        fila.append(crear('th', etiqueta, { scope: 'row' }), crear('td', c.alCargar), crear('td', c.suValor), crear('td', c.valorActual), celda);
        cuerpo.append(fila);
        if (propuesta && input) input.value = propuesta[c.field];
      }
      tabla.append(crear('caption', `Cambios desde que cargó la revisión ${comparacion.revisionCargada}; la revisión actual es ${comparacion.revisionActual}`), cabeza, cuerpo);
      zonaTabla.replaceChildren(tabla);
      entrada('revision').value = comparacion.revisionActual + 1;
      seccion.hidden = false; seccion.focus();
    },
  };
}
