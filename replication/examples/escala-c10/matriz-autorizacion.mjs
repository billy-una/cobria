// Matriz de autorización dentro del inquilino. El aislamiento entre reservas (ver
// aislamiento.mjs) no basta: dentro de reserva-sur un cliente puede intentar leer el
// pedido de otro cliente (falla horizontal) o ejecutar «reembolsar», que solo toca a un
// operador (falla vertical). La matriz declara, por rol y operación, qué relación con el
// recurso hace falta: 'propio' (el principal es su dueño), 'asignado' (el recurso está en
// su lista de asignados, como un guía con sus visitas) o 'cualquiera'.
//
// La decisión usa solo la identidad autenticada (principal) y el recurso leído del
// almacén. Lo que llegue en el cuerpo (rol, inquilino, duenoId, precio, ambito) o en
// cabeceras que reescriben método o ruta se ignora y se informa en `ignorados`: el
// cliente no elige su rol ni convierte un leer en borrar con X-HTTP-Method.

export const ROLES = Object.freeze(['cliente', 'guia', 'operador', 'admin']);
export const OPERACIONES = Object.freeze(['leer', 'editar', 'borrar', 'reembolsar']);
export const RELACIONES = Object.freeze(['propio', 'asignado', 'cualquiera']);

const CAMPOS_CUERPO_IGNORADOS = ['rol', 'inquilino', 'duenoId', 'precio', 'ambito'];
const CABECERAS_IGNORADAS = ['x-http-method', 'x-http-method-override', 'x-original-url', 'x-rewrite-url', 'x-forwarded-for'];

const invalida = (mensaje, extra = {}) => Object.assign(new Error(mensaje), { code: 'AUTHZ_MATRIX_INVALID', ...extra });

// reglas: [{ rol, operacion, relacion }]. Lo que no está declarado está denegado.
// catalogo permite sustituir roles y operaciones conocidos; por omisión, los de la tienda.
export function declararMatriz(reglas, { roles = ROLES, operaciones = OPERACIONES } = {}) {
  if (!Array.isArray(reglas) || reglas.length === 0) throw invalida('La matriz necesita al menos una regla');
  const permisos = new Map();
  for (const r of reglas) {
    if (!roles.includes(r?.rol)) throw invalida(`Rol desconocido: ${r?.rol}`, { rol: r?.rol });
    if (!operaciones.includes(r?.operacion)) throw invalida(`Operación desconocida: ${r?.operacion}`, { operacion: r?.operacion });
    if (!RELACIONES.includes(r?.relacion)) throw invalida(`Relación desconocida: ${r?.relacion}`, { relacion: r?.relacion });
    const clave = `${r.rol}|${r.operacion}`;
    if (!permisos.has(clave)) permisos.set(clave, new Set());
    permisos.get(clave).add(r.relacion);
  }
  return Object.freeze({
    roles: [...roles],
    operaciones: [...operaciones],
    // relacionReal: 'propio' | 'asignado' | 'ajeno'. 'cualquiera' cubre las tres.
    permite(rol, operacion, relacionReal) {
      const rels = permisos.get(`${rol}|${operacion}`);
      if (!rels) return false;
      return rels.has('cualquiera') || (relacionReal !== 'ajeno' && rels.has(relacionReal));
    },
  });
}

function relacionCon(principal, recurso) {
  if (recurso.duenoId === principal.id) return 'propio';
  if ((principal.asignados ?? []).includes(recurso.id)) return 'asignado';
  return 'ajeno';
}

function camposIgnorados(cuerpo, cabeceras) {
  const ignorados = [];
  if (cuerpo && typeof cuerpo === 'object')
    for (const campo of CAMPOS_CUERPO_IGNORADOS) if (campo in cuerpo) ignorados.push(`cuerpo.${campo}`);
  if (cabeceras && typeof cabeceras === 'object')
    for (const nombre of Object.keys(cabeceras)) {
      const n = nombre.toLowerCase();
      if (CABECERAS_IGNORADAS.includes(n)) ignorados.push(`cabecera.${n}`);
    }
  return ignorados;
}

// Devuelve { permitido, motivo, relacion, ignorados }. Lanza si falta la identidad o el
// recurso: sin ellos no hay decisión posible, y denegar en silencio ocultaría el error.
export function decidir(matriz, { principal, operacion, recurso, cuerpo, cabeceras } = {}) {
  if (!principal?.id || !principal?.inquilino || !principal?.rol)
    throw Object.assign(new Error('Falta el principal autenticado'), { code: 'AUTHZ_PRINCIPAL_REQUIRED' });
  if (!recurso?.id || !recurso?.inquilino)
    throw Object.assign(new Error('Falta el recurso leído del almacén'), { code: 'AUTHZ_RESOURCE_REQUIRED' });
  const ignorados = camposIgnorados(cuerpo, cabeceras);
  const salida = (permitido, motivo, relacion) => ({ permitido, motivo, ...(relacion ? { relacion } : {}), ignorados });
  if (recurso.inquilino !== principal.inquilino) return salida(false, 'inquilino-distinto');
  if (!matriz.roles.includes(principal.rol)) return salida(false, 'rol-desconocido');
  if (!matriz.operaciones.includes(operacion)) return salida(false, 'operacion-desconocida');
  const relacion = relacionCon(principal, recurso);
  return matriz.permite(principal.rol, operacion, relacion)
    ? salida(true, 'regla', relacion)
    : salida(false, 'sin-regla', relacion);
}

// Prueba exhaustiva: genera cada celda rol × operación × relación (más el cruce de
// inquilino, que siempre debe denegar) y devuelve las celdas donde la decisión real
// difiere de la matriz declarada. decidirFn: solicitud => { permitido }.
// casos: { inquilino, otroInquilino } con valores ficticios por omisión.
export function recorrerMatriz(matriz, decidirFn, casos = {}) {
  const inquilino = casos.inquilino ?? 'reserva-sur';
  const otroInquilino = casos.otroInquilino ?? 'reserva-norte';
  if (inquilino === otroInquilino) throw invalida('El recorrido necesita dos inquilinos distintos');
  const diferencias = [];
  let celdas = 0;
  for (const rol of matriz.roles)
    for (const operacion of matriz.operaciones)
      for (const relacion of ['propio', 'asignado', 'ajeno', 'otro-inquilino']) {
        celdas++;
        const principal = { id: 'p-1', inquilino, rol, asignados: relacion === 'asignado' ? ['r-1'] : [] };
        const recurso = {
          id: 'r-1',
          inquilino: relacion === 'otro-inquilino' ? otroInquilino : inquilino,
          duenoId: relacion === 'propio' || relacion === 'otro-inquilino' ? 'p-1' : 'p-2',
        };
        const esperado = relacion === 'otro-inquilino' ? false : matriz.permite(rol, operacion, relacion);
        const real = decidirFn({ principal, operacion, recurso }).permitido === true;
        if (real !== esperado) diferencias.push({ rol, operacion, relacion, esperado, real });
      }
  return { celdas, diferencias };
}
