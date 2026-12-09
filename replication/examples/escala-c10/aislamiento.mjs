// Pruebas negativas de aislamiento entre inquilinos (contrato ENG-012). Por cada
// endpoint se crea un recurso como inquilino A y se intenta usarlo como inquilino B.
// La respuesta correcta es 403 o 404 sin datos de A. Un endpoint sin caso negativo
// cuenta como falla: la cobertura es parte del resultado, no un detalle.

const RECHAZOS = new Set([403, 404]);

// endpoints: [{ nombre, metodo, ruta: id => '/patrullas/' + id, cuerpo? }]
// llamar: async ({ metodo, ruta, inquilino, actorId, cuerpo }) => { estado, cuerpo }
// rutaPropia: id => ruta GET con la que A relee su recurso para comprobar que sigue intacto.
// crear: async (inquilino) => { id, marca } — crea un recurso de prueba y devuelve un
//        texto único (marca) que no debe aparecer en ninguna respuesta a otro inquilino.
export async function probarAislamiento({ endpoints, llamar, crear, rutaPropia, inquilinos, declarados }) {
  if (!Array.isArray(inquilinos) || inquilinos.length !== 2 || inquilinos[0] === inquilinos[1])
    throw Object.assign(new Error('Hacen falta dos inquilinos distintos'), { code: 'ISOLATION_TENANTS_INVALID' });
  const [a, b] = inquilinos;
  const casos = [];
  for (const endpoint of endpoints) {
    const recurso = await crear(a);
    const respuesta = await llamar({ metodo: endpoint.metodo, ruta: endpoint.ruta(recurso.id), inquilino: b, actorId: `prueba-${b}`, cuerpo: endpoint.cuerpo });
    const filtrado = JSON.stringify(respuesta.cuerpo ?? null).includes(recurso.marca);
    // Para un listado, 200 es válido si no trae nada de A; para lo demás se exige rechazo.
    const ok = !filtrado && (endpoint.listado ? respuesta.estado === 200 || RECHAZOS.has(respuesta.estado) : RECHAZOS.has(respuesta.estado));
    // Después de un intento de cambio o borrado, A debe seguir viendo su recurso intacto.
    let intacto = true;
    if (endpoint.metodo !== 'GET') {
      const propia = await llamar({ metodo: 'GET', ruta: rutaPropia(recurso.id), inquilino: a, actorId: `prueba-${a}` });
      intacto = propia.estado === 200 && JSON.stringify(propia.cuerpo).includes(recurso.marca);
    }
    casos.push({ endpoint: endpoint.nombre, estado: respuesta.estado, filtrado, intacto, ok: ok && intacto });
  }
  // Cobertura: cada endpoint declarado por el servicio tiene su caso negativo.
  const probados = new Set(endpoints.map(e => e.nombre));
  const sinProbar = (declarados ?? []).filter(n => !probados.has(n));
  const fallas = casos.filter(c => !c.ok).map(c => c.endpoint);
  return {
    ok: fallas.length === 0 && sinProbar.length === 0,
    casos,
    fallas,
    sinProbar,
    ...(sinProbar.length ? { code: 'ISOLATION_ENDPOINT_UNTESTED' } : fallas.length ? { code: 'ISOLATION_LEAK' } : {}),
  };
}
