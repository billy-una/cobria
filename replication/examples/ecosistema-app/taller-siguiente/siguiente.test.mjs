// Prueba del taller siguiente (manual 61): cada unidad produce su salida y su fallo
// provocado muestra el texto que la guía promete. Se ejecuta sobre una copia temporal.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const aqui = import.meta.dirname;
const unidades = [
  { archivo: '12-recorrer.mjs', salida: 'Total: 6\nPor especie: {"colibrí":5,"tucán":1}\nColibríes por visita: 3, 2',
    fallo: { de: 'total += o.cantidad', a: 'total = o.cantidad', marca: 'Total: 2' } },
  { archivo: '13-esperar.mjs', salida: 'inmediato → promesa → temporizador\nconteo listo',
    fallo: { de: "contarLuegoDeEsperar().then(texto => console.log(texto));", a: 'console.log(contarLuegoDeEsperar());', marca: 'Promise { <pending> }' } },
  { archivo: '14-patron.mjs', salida: 'obs-001: válido\nxobs-001: rechazado\nobs-001; borrar todo: rechazado\nobs-1: rechazado\nEspecie larga: rechazada',
    fallo: { de: '/^obs-\\d{3}$/', a: '/obs-\\d{3}/', marca: 'obs-001; borrar todo: válido' } },
  { archivo: '15-recursion.mjs', salida: 'Observaciones en toda la reserva: 10',
    fallo: { de: 'console.log(`Observaciones', a: 'reserva.partes[1].partes.push(reserva);\nconsole.log(`Observaciones', marca: 'Jerarquía demasiado profunda o con un ciclo', salidaCodigo: 1 } },
  { archivo: '16-depurar.mjs', salida: 'Aceptada: 3\nRechazada: CANTIDAD_INVALIDA',
    fallo: { de: 'Aceptada: ${validarCantidad(entrada)}', a: 'Aceptada: ${validarCantida(entrada)}', marca: 'ReferenceError: validarCantida is not defined', salidaCodigo: 1 } },
];

const ejecutar = archivo => spawnSync(process.execPath, [archivo], { encoding: 'utf8', timeout: 10000 });

for (const u of unidades) {
  test(`${u.archivo}: salida esperada y fallo provocado`, () => {
    const original = ejecutar(path.join(aqui, u.archivo));
    assert.equal(original.status, 0, original.stderr);
    assert.equal(original.stdout.trim(), u.salida);
    const copia = fs.mkdtempSync(path.join(os.tmpdir(), 'cobria-siguiente-'));
    const texto = fs.readFileSync(path.join(aqui, u.archivo), 'utf8');
    assert.equal(texto.split(u.fallo.de).length, 2, 'el cambio localiza un solo fragmento');
    fs.writeFileSync(path.join(copia, u.archivo), texto.replace(u.fallo.de, u.fallo.a));
    const r = ejecutar(path.join(copia, u.archivo));
    assert.equal(r.status, u.fallo.salidaCodigo ?? 0);
    assert.ok((r.stdout + r.stderr).includes(u.fallo.marca), r.stdout + r.stderr);
    fs.rmSync(copia, { recursive: true });
  });
}

test('un error inesperado no se esconde: sale con su traza', () => {
  const copia = fs.mkdtempSync(path.join(os.tmpdir(), 'cobria-siguiente-'));
  const texto = fs.readFileSync(path.join(aqui, '16-depurar.mjs'), 'utf8').replace('for (const entrada of [3, 0])', "for (const entrada of [3, 0, 'x'.y.z])");
  fs.writeFileSync(path.join(copia, '16-depurar.mjs'), texto);
  const r = ejecutar(path.join(copia, '16-depurar.mjs'));
  assert.equal(r.status, 1);
  assert.match(r.stderr, /TypeError[\s\S]*16-depurar\.mjs:\d+/);
  fs.rmSync(copia, { recursive: true });
});
