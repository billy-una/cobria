// Usuarios lejos de la región (contrato ENG-011): latencia mínima por distancia,
// presupuesto por zona, reutilización de conexiones, caché local con vencimiento y
// estado real de la conexión a la base. Lógica pura: la red y el almacén se inyectan.

const error = (code, message) => Object.assign(new Error(message), { code });

// La luz en fibra recorre unos 200 km por milisegundo. Las rutas reales no son líneas
// rectas: el factor de ruta es un supuesto declarado, no una medición.
const KM_POR_MS_EN_FIBRA = 200;

// Distancia sobre la superficie terrestre (fórmula del haversine), en kilómetros.
export function distanciaKm(a, b) {
  const rad = g => (g * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

// Ida y vuelta mínima entre dos puntos. Ningún proveedor la puede bajar: es física.
export function idaYVueltaMinimaMs(a, b, factorRuta = 1.5) {
  if (!(factorRuta >= 1)) throw error('LATENCY_ROUTE_FACTOR_INVALID', 'El factor de ruta debe ser 1 o mayor');
  return (2 * distanciaKm(a, b) * factorRuta) / KM_POR_MS_EN_FIBRA;
}

// Una operación cuesta varias idas y vueltas. Con conexión nueva: TCP (1), TLS 1.3 (1) y
// la consulta (1). Con conexión reutilizada solo la consulta. Una pantalla que hace tres
// consultas en serie paga tres veces.
export const IDAS_Y_VUELTAS = { conexionNueva: 3, conexionReutilizada: 1 };

// Compara cada zona con su presupuesto para una región dada.
export function evaluarZonas({ region, zonas, consultasEnSerie = 1, reutiliza = true, factorRuta = 1.5 }) {
  if (!region || !Array.isArray(zonas) || zonas.length === 0) throw error('LATENCY_ZONES_REQUIRED', 'Faltan región o zonas');
  if (!Number.isSafeInteger(consultasEnSerie) || consultasEnSerie < 1) throw error('LATENCY_QUERIES_INVALID', 'Consultas en serie inválidas');
  // La primera consulta abre la conexión si no se reutiliza; las demás van por la misma.
  const idas = (reutiliza ? IDAS_Y_VUELTAS.conexionReutilizada : IDAS_Y_VUELTAS.conexionNueva) + (consultasEnSerie - 1);
  return zonas.map(z => {
    if (!(z.presupuestoMs > 0)) throw error('LATENCY_BUDGET_REQUIRED', `Zona sin presupuesto: ${z.nombre}`);
    const ida = idaYVueltaMinimaMs(region, z, factorRuta);
    const minimoMs = Math.round(ida * idas);
    return { zona: z.nombre, idaYVueltaMs: Math.round(ida), idasYVueltas: idas, minimoMs, presupuestoMs: z.presupuestoMs, cumple: minimoMs <= z.presupuestoMs };
  });
}

// Elige la región candidata que deja más zonas dentro del presupuesto, pesadas por sus
// usuarios; a igualdad, la de menor latencia media pesada.
export function elegirRegion({ candidatas, zonas, ...opciones }) {
  if (!Array.isArray(candidatas) || candidatas.length === 0) throw error('LATENCY_REGIONS_REQUIRED', 'Faltan regiones candidatas');
  const puntuadas = candidatas.map(region => {
    const evaluacion = evaluarZonas({ region, zonas, ...opciones });
    const total = zonas.reduce((t, z) => t + (z.usuarios ?? 1), 0);
    const cubiertos = evaluacion.reduce((t, e, i) => t + (e.cumple ? zonas[i].usuarios ?? 1 : 0), 0);
    const media = evaluacion.reduce((t, e, i) => t + e.minimoMs * (zonas[i].usuarios ?? 1), 0) / total;
    return { region: region.nombre, cubiertos: cubiertos / total, mediaMs: Math.round(media), evaluacion };
  });
  puntuadas.sort((a, b) => b.cubiertos - a.cubiertos || a.mediaMs - b.mediaMs);
  return { elegida: puntuadas[0].region, candidatas: puntuadas };
}

// Grupo de conexiones: abre como máximo `maximo` y las reutiliza. Quien llega cuando
// todas están ocupadas espera su turno en lugar de abrir otra.
export function crearGrupoConexiones({ abrir, maximo }) {
  if (typeof abrir !== 'function' || !Number.isSafeInteger(maximo) || maximo < 1) throw error('POOL_CONFIG_INVALID', 'Grupo mal configurado');
  const libres = [], espera = [];
  let abiertas = 0, aperturas = 0, cerrado = false;
  const tomar = async () => {
    if (cerrado) throw error('POOL_CLOSED', 'Grupo cerrado');
    if (libres.length) return libres.pop();
    if (abiertas < maximo) { abiertas++; aperturas++; return abrir(); }
    return new Promise((resolver, rechazar) => espera.push({ resolver, rechazar }));
  };
  const devolver = conexion => { const siguiente = espera.shift(); siguiente ? siguiente.resolver(conexion) : libres.push(conexion); };
  return {
    async usar(fn) {
      const conexion = await tomar();
      try { return await fn(conexion); } finally { devolver(conexion); }
    },
    estadisticas: () => ({ abiertas, aperturas, libres: libres.length, esperando: espera.length }),
    cerrar() { cerrado = true; for (const e of espera.splice(0)) e.rechazar(error('POOL_CLOSED', 'Grupo cerrado')); },
  };
}

// Caché local persistente. `almacen` tiene get/set asíncronos (en el navegador sería
// IndexedDB). La clave lleva el ámbito para que dos reservas no compartan datos en el
// mismo equipo. Si la red falla, se sirve lo guardado marcado como vencido, hasta un
// límite; pasado ese límite se informa el error en lugar de mostrar datos viejos.
export function crearCacheLocal({ almacen, frescoMs, maximoVencidoMs, reloj = Date.now }) {
  if (!almacen?.get || !almacen?.set || !(frescoMs > 0) || !(maximoVencidoMs >= frescoMs)) throw error('CACHE_CONFIG_INVALID', 'Caché mal configurada');
  return {
    async obtener({ ambito, clave }, cargar) {
      if (!ambito || !clave) throw error('CACHE_SCOPE_REQUIRED', 'La caché necesita ámbito y clave');
      const k = `${ambito}|${clave}`;
      const guardado = await almacen.get(k);
      const edad = guardado ? reloj() - guardado.guardadoEn : Infinity;
      if (edad <= frescoMs) return { valor: guardado.valor, origen: 'cache', edadMs: edad };
      try {
        const valor = await cargar();
        await almacen.set(k, { valor, guardadoEn: reloj() });
        return { valor, origen: 'red', edadMs: 0 };
      } catch (causa) {
        if (edad <= maximoVencidoMs) return { valor: guardado.valor, origen: 'cache-vencida', edadMs: edad, code: 'CACHE_SERVED_STALE' };
        throw Object.assign(error('CACHE_UNAVAILABLE', 'Sin red y sin copia utilizable'), { cause: causa });
      }
    },
  };
}

// Estado real de la conexión. Que el navegador diga «en línea» solo significa que hay
// red local; la base puede estar caída o inalcanzable. Por eso se sondea la base con un
// tiempo máximo, y una sola falla no basta para declararla caída.
export function crearMonitorConexion({ sondear, tiempoMaximoMs = 3000, fallasParaCaida = 2, reloj = Date.now }) {
  if (typeof sondear !== 'function' || !Number.isSafeInteger(fallasParaCaida) || fallasParaCaida < 1) throw error('MONITOR_CONFIG_INVALID', 'Monitor mal configurado');
  let estado = 'desconocido', desde = reloj(), fallas = 0;
  const pasarA = nuevo => { if (nuevo !== estado) { estado = nuevo; desde = reloj(); } };
  return {
    async actualizar({ navegadorEnLinea }) {
      if (!navegadorEnLinea) { pasarA('sin-red'); return this.estado(); }
      let temporizador;
      const limite = new Promise((_, rechazar) => { temporizador = setTimeout(() => rechazar(error('MONITOR_TIMEOUT', 'La base no respondió a tiempo')), tiempoMaximoMs); });
      try {
        await Promise.race([sondear(), limite]);
        fallas = 0;
        pasarA('conectado');
      } catch {
        fallas++;
        pasarA(fallas >= fallasParaCaida ? 'base-caida' : 'degradado');
      } finally { clearTimeout(temporizador); }
      return this.estado();
    },
    estado: () => ({ estado, desde, fallasSeguidas: fallas }),
  };
}
