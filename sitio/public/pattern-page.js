// Botones «Copiar código» de las fichas HTML estáticas (public/patrones/*/index.html).
// Un solo oyente de clic para toda la página: busca el botón con data-copy, copia el
// texto del bloque indicado y avisa en el elemento .toast durante unos segundos.
const toast=document.querySelector(".toast");
document.addEventListener("click",async event=>{const button=event.target.closest("[data-copy]");if(!button)return;const target=document.getElementById(button.dataset.copy);if(!target)return;try{await navigator.clipboard.writeText(target.innerText);button.textContent="Copiado";toast.textContent="Código copiado al portapapeles";toast.dataset.visible="true";setTimeout(()=>{button.textContent="Copiar código";toast.dataset.visible="false"},1800)}catch{toast.textContent="No se pudo copiar; seleccione el código manualmente";toast.dataset.visible="true"}});
