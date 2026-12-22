// Recorrer una colección: hacer lo mismo con cada elemento de una lista.
const observaciones = [
  { especie: 'colibrí', cantidad: 3 },
  { especie: 'tucán', cantidad: 1 },
  { especie: 'colibrí', cantidad: 2 },
];

// for...of visita cada elemento en orden.
let total = 0;
for (const o of observaciones) total += o.cantidad;
console.log(`Total: ${total}`);

// Agrupar: un objeto cuyas llaves son las especies.
const porEspecie = {};
for (const o of observaciones) porEspecie[o.especie] = (porEspecie[o.especie] ?? 0) + o.cantidad;
console.log(`Por especie: ${JSON.stringify(porEspecie)}`);

// filter elige, map transforma; ninguno cambia la lista original.
const colibries = observaciones.filter(o => o.especie === 'colibrí').map(o => o.cantidad);
console.log(`Colibríes por visita: ${colibries.join(', ')}`);
