"use strict";
/* eslint-disable @typescript-eslint/no-require-imports */

// Vinext beta genera una identidad RSC aleatoria incluso cuando Next recibe un
// generateBuildId estable. Esa identidad cambia los nombres de chunks sin
// cambiar el programa. Este preload solo actúa durante `npm run build` y fija
// ese material de construcción; no interviene en el servidor ni en ejecución.
// Se carga con NODE_OPTIONS=--require desde el script «build» de package.json.
// La semilla depende solo de la versión: dos construcciones de la misma versión
// producen los mismos nombres de archivo y se pueden comparar byte a byte.
if (process.env.COBRIA_DETERMINISTIC_BUILD === "1") {
  const crypto = require("node:crypto");
  const { syncBuiltinESMExports } = require("node:module");
  const seed = crypto
    .createHash("sha256")
    .update("COBRIA|ecosistema-1.0.0-rc12|vinext-rsc-build-identity")
    .digest();

  // Reemplaza randomBytes por una secuencia fija que repite la semilla. Respeta las
  // dos formas de llamada de Node: con callback (asíncrona) y sin ella (devuelve el Buffer).
  crypto.randomBytes = function deterministicRandomBytes(size, callback) {
    const output = Buffer.alloc(size);
    for (let offset = 0; offset < size; offset += 1) {
      output[offset] = seed[offset % seed.length];
    }
    if (typeof callback === "function") {
      queueMicrotask(() => callback(null, output));
      return undefined;
    }
    return output;
  };
  // Propaga el reemplazo a quien importe node:crypto como módulo ES.
  syncBuiltinESMExports();
}
