import assert from 'node:assert/strict';
import { ServerResponse } from 'node:http';
import { sendWebResponse } from '../../sitio/node_modules/vinext/dist/server/prod-server.js';

// Sonda del proveedor instalado, no parche ni prueba del servidor completo.
// Un destino ya destruido modela una desconexión anterior al envío del cuerpo.
const response = new ServerResponse({ method: 'GET' });
response.destroy();
let observed;
try {
  await sendWebResponse(new Response('prueba sintética'), { method: 'GET', headers: {} }, response, false);
} catch (error) { observed = error.code; }
assert.equal(observed, 'ERR_STREAM_UNABLE_TO_PIPE');
console.log(JSON.stringify({
  kind: 'sonda-proveedor-no-servidor-integral', node: process.version,
  observed, reproduced: true, fixed: false,
  limit: 'Reproduce la firma con un destino destruido; no demuestra que explique todos los mensajes de C10.',
}, null, 2));
