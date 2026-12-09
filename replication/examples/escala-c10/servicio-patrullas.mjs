// Servicio en memoria de patrullas, solo para el taller. Cada patrulla pertenece a una
// reserva (el inquilino). `olvidarAmbitoEn` reproduce el error más común: un endpoint que
// busca por id y olvida comprobar el ámbito. Sirve para ver que la prueba negativa lo detecta.

export const ENDPOINTS = ['leer', 'listar', 'actualizar', 'borrar'];

export function crearServicioPatrullas({ olvidarAmbitoEn = [] } = {}) {
  const patrullas = new Map(); // id → { id, reserva, nota }
  let siguiente = 1;
  const descuidado = new Set(olvidarAmbitoEn);
  // Busca la patrulla y, salvo en el endpoint descuidado, exige que sea de la misma reserva.
  // Otro ámbito recibe 404, igual que un id inexistente.
  const buscar = (endpoint, id, inquilino) => {
    const p = patrullas.get(id);
    if (!p) return null;
    return descuidado.has(endpoint) || p.reserva === inquilino ? p : null;
  };

  return {
    endpoints: ENDPOINTS,
    async crear(inquilino) {
      const id = `p${siguiente++}`;
      const marca = `nota-secreta-${inquilino}-${id}`;
      patrullas.set(id, { id, reserva: inquilino, nota: marca });
      return { id, marca };
    },
    async llamar({ metodo, ruta, inquilino, actorId, cuerpo }) {
      if (!inquilino || !actorId) return { estado: 401, cuerpo: { code: 'AUTH_REQUIRED' } };
      const [, recurso, id] = ruta.split('/');
      if (recurso !== 'patrullas') return { estado: 404, cuerpo: { code: 'NOT_FOUND' } };
      if (metodo === 'GET' && !id) {
        const propias = [...patrullas.values()].filter(p => descuidado.has('listar') || p.reserva === inquilino);
        return { estado: 200, cuerpo: propias };
      }
      const endpoint = { GET: 'leer', PUT: 'actualizar', DELETE: 'borrar' }[metodo];
      const p = endpoint && buscar(endpoint, id, inquilino);
      if (!p) return { estado: 404, cuerpo: { code: 'NOT_FOUND' } };
      if (metodo === 'GET') return { estado: 200, cuerpo: p };
      if (metodo === 'PUT') { p.nota = String(cuerpo?.nota ?? ''); return { estado: 200, cuerpo: { id: p.id } }; }
      patrullas.delete(id);
      return { estado: 204, cuerpo: null };
    },
  };
}

// Casos negativos listos para `probarAislamiento`, uno por endpoint del servicio.
export const casosPatrullas = [
  { nombre: 'leer', metodo: 'GET', ruta: id => `/patrullas/${id}` },
  { nombre: 'listar', metodo: 'GET', ruta: () => '/patrullas', listado: true },
  { nombre: 'actualizar', metodo: 'PUT', ruta: id => `/patrullas/${id}`, cuerpo: { nota: 'cambiada por otra reserva' } },
  { nombre: 'borrar', metodo: 'DELETE', ruta: id => `/patrullas/${id}` },
];
