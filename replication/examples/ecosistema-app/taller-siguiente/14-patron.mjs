// Expresiones regulares: describir la forma de un texto. ^ y $ anclan al inicio y al fin;
// sin anclas, el patrón aprueba cualquier texto que CONTENGA la forma.
const idValido = /^obs-\d{3}$/;
for (const id of ['obs-001', 'xobs-001', 'obs-001; borrar todo', 'obs-1']) {
  console.log(`${id}: ${idValido.test(id) ? 'válido' : 'rechazado'}`);
}

// Un patrón con repeticiones anidadas como /^(a+)+$/ puede tardar muchísimo con un texto
// casi válido y largo (ReDoS). Defensa: patrones simples y un largo máximo ANTES de probar.
const LARGO_MAXIMO = 40;
const especieValida = texto => texto.length <= LARGO_MAXIMO && /^[a-záéíóúñ ]+$/.test(texto);
console.log(`Especie larga: ${especieValida('a'.repeat(5000)) ? 'válida' : 'rechazada'}`);
