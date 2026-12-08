// Pruebas de la función pura de la portada (app/transicion-codigo.mjs).
import test from "node:test";
import assert from "node:assert/strict";
import { estadoTransicion, avanceSeccion } from "../app/transicion-codigo.mjs";

test("la portada pasa del código «antes» tachado al «después» completo", () => {
  assert.deepEqual(estadoTransicion(0, 10), { fase: "antes", tachado: 0, mostradas: 0 });
  assert.equal(estadoTransicion(0.4, 10).fase, "tachando");
  assert.deepEqual(estadoTransicion(1, 10), { fase: "despues", tachado: 1, mostradas: 10 });
  assert.equal(estadoTransicion(-2, 4).fase, "antes");
  assert.equal(estadoTransicion(Number.NaN, 4).fase, "antes");
  assert.throws(() => estadoTransicion(0.5, 0), /TRANSICION_LINEAS_INVALIDAS/);
});

test("el avance de la sección fijada queda entre 0 y 1", () => {
  assert.equal(avanceSeccion(0, 3000, 800), 0);
  assert.equal(avanceSeccion(-1100, 3000, 800), 0.5);
  assert.equal(avanceSeccion(-9999, 3000, 800), 1);
  assert.equal(avanceSeccion(0, 500, 800), 1);
});
