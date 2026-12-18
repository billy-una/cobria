// Prueba. Dos escrituras simultáneas con la misma revisión: una gana y la otra recibe
// STALE_REVISION. Los dobles imitan lo que garantiza cada almacén real: MongoDB, un
// índice único sobre {ambito, id}; CouchDB, rechazo con 409 si el _rev no es el vigente.
// Una pausa entre operaciones deja que las dos escrituras se intercalen, como en producción.
import test from 'node:test';
import assert from 'node:assert/strict';
import { RepositorioMongoDB } from '../src/infrastructure/repositorio-mongodb.mjs';
import { RepositorioCouchDB } from '../src/infrastructure/repositorio-couchdb.mjs';

const pausa = () => new Promise(r => setTimeout(r, 5));
const doc = (revision, especie) => ({ ambito: 'bosque-a', id: 'obs-1', revision, especie });

function coleccionMongo() {
  const datos = new Map();
  const clave = f => `${f.ambito}:${f.id}`;
  const coincide = (actual, f) => actual && (f.revision?.$lt === undefined || actual.revision < f.revision.$lt);
  return {
    datos,
    async findOne(f) { await pausa(); return structuredClone(datos.get(clave(f)) ?? null); },
    find: f => ({ toArray: async () => [...datos.values()].filter(d => d.ambito === f.ambito) }),
    async insertOne(d) {
      await pausa();
      if (datos.has(clave(d))) throw Object.assign(new Error('E11000 duplicate key'), { code: 11000 });
      datos.set(clave(d), structuredClone(d));
    },
    async replaceOne(f, d, { upsert = false } = {}) {
      await pausa();
      const actual = datos.get(clave(f));
      if (coincide(actual, f)) { datos.set(clave(f), structuredClone(d)); return { matchedCount: 1, upsertedCount: 0 }; }
      if (!upsert) return { matchedCount: 0, upsertedCount: 0 };
      // Con upsert, no coincidir significa insertar; el índice único lo impide si ya existe.
      if (actual) throw Object.assign(new Error('E11000 duplicate key'), { code: 11000 });
      datos.set(clave(f), structuredClone(d));
      return { matchedCount: 0, upsertedCount: 1 };
    },
  };
}

function couchFalso() {
  const datos = new Map();
  let version = 0;
  const responder = (status, body) => ({ status, ok: status >= 200 && status < 300, json: async () => body });
  const fetch = async (url, opciones = {}) => {
    await pausa();
    const id = decodeURIComponent(url.split('/').at(-1));
    if (!opciones.method) return datos.has(id) ? responder(200, structuredClone(datos.get(id))) : responder(404, {});
    const cuerpo = JSON.parse(opciones.body);
    const actual = datos.get(id);
    if ((actual?._rev ?? null) !== (cuerpo._rev ?? null)) return responder(409, { error: 'conflict' });
    datos.set(id, { ...cuerpo, _rev: `${++version}-x` });
    return responder(201, { ok: true });
  };
  return { datos, fetch };
}

const resultados = async promesas => (await Promise.allSettled(promesas)).map(r => r.status === 'fulfilled' ? 'ok' : (r.reason.codigo ?? r.reason.message));

test('MongoDB: dos escrituras simultáneas de la misma revisión no se pisan', async () => {
  const coleccion = coleccionMongo();
  const repo = new RepositorioMongoDB(coleccion, {});
  await repo.guardar(doc(1, 'colibri'));
  const r = await resultados([repo.guardar(doc(2, 'tucan')), repo.guardar(doc(2, 'rana'))]);
  assert.deepEqual(r.sort(), ['STALE_REVISION', 'ok']);
  assert.equal(coleccion.datos.get('bosque-a:obs-1').revision, 2);
});

test('MongoDB: dos altas simultáneas del mismo documento no se pisan', async () => {
  const coleccion = coleccionMongo();
  const repo = new RepositorioMongoDB(coleccion, {});
  const r = await resultados([repo.guardar(doc(1, 'tucan')), repo.guardar(doc(1, 'rana'))]);
  assert.deepEqual(r.sort(), ['STALE_REVISION', 'ok']);
});

test('MongoDB: una revisión anterior se rechaza y otros errores no se disfrazan', async () => {
  const coleccion = coleccionMongo();
  const repo = new RepositorioMongoDB(coleccion, {});
  await repo.guardar(doc(3, 'colibri'));
  await assert.rejects(repo.guardar(doc(2, 'tucan')), e => e.codigo === 'STALE_REVISION');
  coleccion.replaceOne = async () => { throw Object.assign(new Error('red caída'), { code: 6 }); };
  await assert.rejects(repo.guardar(doc(4, 'tucan')), /red caída/);
});

test('CouchDB: dos escrituras simultáneas dan STALE_REVISION, no PROVIDER_FAILURE', async () => {
  const couch = couchFalso();
  const repo = new RepositorioCouchDB('http://couch.local', 'cobria', couch.fetch);
  await repo.guardar(doc(1, 'colibri'));
  const r = await resultados([repo.guardar(doc(2, 'tucan')), repo.guardar(doc(2, 'rana'))]);
  assert.deepEqual(r.sort(), ['STALE_REVISION', 'ok']);
  const altas = await resultados([
    repo.guardar({ ...doc(1, 'tucan'), id: 'obs-2' }), repo.guardar({ ...doc(1, 'rana'), id: 'obs-2' })]);
  assert.deepEqual(altas.sort(), ['STALE_REVISION', 'ok']);
});
