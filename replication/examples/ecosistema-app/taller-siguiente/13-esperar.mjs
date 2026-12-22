// Esperar sin bloquear: el orden en que JavaScript ejecuta lo inmediato, las promesas y
// los temporizadores. Una sola línea de ejecución; lo que espera vuelve a la cola.
const pasos = [];
setTimeout(() => { pasos.push('temporizador'); console.log(pasos.join(' → ')); }, 0);
Promise.resolve().then(() => pasos.push('promesa'));
pasos.push('inmediato');

// await pausa esta función, no el programa: mientras tanto corre lo demás.
async function contarLuegoDeEsperar() {
  await new Promise(resolver => setTimeout(resolver, 10));
  return 'conteo listo';
}
contarLuegoDeEsperar().then(texto => console.log(texto));
