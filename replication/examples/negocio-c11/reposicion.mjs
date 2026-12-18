// Reponer existencias con pocos datos. Las existencias del sistema son una estimación: el
// libro de movimientos dice cuántas camisetas «debería» haber en la tienda de la reserva,
// pero la merma, los errores de registro y los robos hacen que la estantería diga otra
// cosa. El conteo físico corrige la estimación con un ajuste anexado y con motivo; nunca se
// sobrescribe el saldo. La reposición usa un punto de pedido calculado por remuestreo
// (bootstrap) de la demanda observada, con semilla inyectada para que el cálculo se repita.
// Para tasas con pocos intentos (inasistencias en una salida nueva de visitas guiadas) se
// combina una previa declarada con lo observado: 0 de 5 no significa «nunca pasa».
//
// Movimiento: { productoId, cantidad (+ entra / − sale), tipo, motivo?, fecha (ISO) }.
// Tipos que este módulo interpreta: 'venta' (cantidad negativa) y 'ajuste-conteo'.

const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });

// ------------------------------------------------------------------- Existencias y conteos

/** Saldo estimado de un producto: suma de su libro de movimientos. */
export function existencias(movimientos, productoId) {
  return movimientos.filter(m => m.productoId === productoId).reduce((total, m) => total + m.cantidad, 0);
}

/** Convierte un conteo físico en un movimiento de ajuste por la diferencia. No modifica el
 *  libro: devuelve el movimiento para anexarlo. Si el conteo coincide, devuelve null. */
export function registrarConteo(movimientos, { productoId, contado, motivo, quien, fecha }) {
  if (!Number.isSafeInteger(contado) || contado < 0)
    throw error('COUNT_INVALID', 'El conteo debe ser un entero no negativo', { contado });
  if (!motivo || !String(motivo).trim())
    throw error('ADJUSTMENT_REASON_REQUIRED', 'Un ajuste de inventario necesita un motivo');
  if (!quien || !fecha) throw error('COUNT_FIELDS_REQUIRED', 'El conteo necesita quién contó y la fecha');
  const sistema = existencias(movimientos, productoId);
  const diferencia = contado - sistema;
  if (diferencia === 0) return null;
  return Object.freeze({ productoId, cantidad: diferencia, tipo: 'ajuste-conteo', motivo, quien, fecha, sistema, contado });
}

/** Merma en una ventana [desde, hasta): unidades perdidas en ajustes negativos sobre las
 *  unidades vendidas. Sin ventas la tasa no se inventa: queda null. */
export function tasaDeMerma(movimientos, { desde, hasta, umbral = 0.02 }) {
  if (!desde || !hasta || desde >= hasta) throw error('WINDOW_INVALID', 'La ventana necesita desde < hasta');
  const enVentana = movimientos.filter(m => m.fecha >= desde && m.fecha < hasta);
  const perdidas = -enVentana.filter(m => m.tipo === 'ajuste-conteo' && m.cantidad < 0).reduce((t, m) => t + m.cantidad, 0);
  const vendidas = -enVentana.filter(m => m.tipo === 'venta').reduce((t, m) => t + m.cantidad, 0);
  const tasa = vendidas > 0 ? perdidas / vendidas : null;
  return { perdidas, vendidas, tasa, alerta: tasa === null ? perdidas > 0 : tasa > umbral };
}

// ------------------------------------------------------------------------ Punto de pedido

// PRNG pequeño y determinista (mulberry32): la misma semilla da la misma secuencia.
export function crearAleatorio(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const media = xs => xs.reduce((t, x) => t + x, 0) / xs.length;

function validarDemanda(demandaDiaria, plazoDias) {
  if (!Number.isSafeInteger(plazoDias) || plazoDias < 1) throw error('LEAD_TIME_INVALID', 'El plazo debe ser un entero de días mayor que 0');
  if (!Array.isArray(demandaDiaria) || demandaDiaria.some(d => !Number.isFinite(d) || d < 0))
    throw error('DEMAND_INVALID', 'La demanda diaria debe ser una lista de cantidades no negativas');
}

/** Punto de pedido: cuantil `nivelServicio` de la demanda total durante el plazo, estimada
 *  sumando `plazoDias` días tomados al azar (con reemplazo) del historial. Pide al menos
 *  2×plazo días de historial; con menos, la cola de la distribución es pura suposición. */
export function puntoDePedido({ demandaDiaria, plazoDias, nivelServicio, semilla, remuestras = 2000 }) {
  validarDemanda(demandaDiaria, plazoDias);
  if (!(nivelServicio > 0 && nivelServicio < 1)) throw error('SERVICE_LEVEL_INVALID', 'El nivel de servicio debe estar entre 0 y 1, sin incluirlos');
  if (demandaDiaria.length < 2 * plazoDias)
    throw error('INSUFFICIENT_HISTORY', `Se necesitan al menos ${2 * plazoDias} días de historial`, { dias: demandaDiaria.length });
  if (!Number.isSafeInteger(semilla)) throw error('SEED_REQUIRED', 'El remuestreo necesita una semilla entera');
  if (!Number.isSafeInteger(remuestras) || remuestras < 100) throw error('RESAMPLES_INVALID', 'Use al menos 100 remuestras');
  const azar = crearAleatorio(semilla), totales = [];
  for (let r = 0; r < remuestras; r++) {
    let total = 0;
    for (let d = 0; d < plazoDias; d++) total += demandaDiaria[Math.floor(azar() * demandaDiaria.length)];
    totales.push(total);
  }
  totales.sort((a, b) => a - b);
  const punto = Math.ceil(totales[Math.min(totales.length - 1, Math.ceil(nivelServicio * totales.length) - 1)]);
  const demandaEsperada = media(demandaDiaria) * plazoDias;
  return { demandaEsperada, seguridad: Math.max(0, punto - demandaEsperada), puntoDePedido: punto, remuestras, semilla };
}

/** Sugerencia de pedido. Si la posición (existencias + en camino) llegó al punto, pide lo
 *  necesario para cubrir la demanda esperada del horizonte más la seguridad. Es una
 *  sugerencia: la decisión de comprar sigue siendo de una persona. */
export function sugerirPedido({ existencias: enTienda, enCamino = 0, puntoDePedido: punto, demandaDiaria, plazoDias, horizonteDias }) {
  validarDemanda(demandaDiaria, plazoDias);
  if (!Number.isSafeInteger(horizonteDias) || horizonteDias < plazoDias)
    throw error('HORIZON_SHORTER_THAN_LEAD_TIME', 'El horizonte debe cubrir al menos el plazo de entrega');
  if (!demandaDiaria.length) throw error('INSUFFICIENT_HISTORY', 'Sin historial de demanda no se sugiere un pedido');
  const posicion = enTienda + enCamino, diaria = media(demandaDiaria);
  if (posicion > punto) return { pedir: false, cantidad: 0, posicion };
  const seguridad = Math.max(0, punto - diaria * plazoDias);
  const objetivo = diaria * horizonteDias + seguridad;
  const cantidad = Math.max(0, Math.ceil(objetivo - posicion));
  return { pedir: cantidad > 0, cantidad, posicion, objetivo };
}

// ------------------------------------------------------------------ Tasas con pocos datos

const Z95 = 1.959964;

/** Tasa con previa Beta(alfa, beta). Media posterior (alfa + éxitos) / (alfa + beta +
 *  intentos) e intervalo creíble del 95 % por aproximación normal a la Beta posterior,
 *  recortado a [0, 1]. Es una aproximación declarada: con muy pocos datos el intervalo real
 *  es asimétrico. Nunca devuelve 0 por 0 de 5 ni NaN por 0 de 0. */
export function tasaConPrevia({ exitos, intentos, previa }) {
  const { alfa, beta } = previa ?? {};
  if (!(alfa > 0 && beta > 0 && Number.isFinite(alfa) && Number.isFinite(beta)))
    throw error('PRIOR_INVALID', 'La previa necesita alfa y beta positivos');
  if (!Number.isSafeInteger(intentos) || !Number.isSafeInteger(exitos) || intentos < 0 || exitos < 0 || exitos > intentos)
    throw error('RATE_DATA_INVALID', 'Los éxitos deben ser enteros entre 0 y los intentos');
  const a = alfa + exitos, b = beta + intentos - exitos, n = a + b;
  const media = a / n, desviacion = Math.sqrt((a * b) / (n * n * (n + 1)));
  return {
    media,
    intervalo: [Math.max(0, media - Z95 * desviacion), Math.min(1, media + Z95 * desviacion)],
    metodo: 'beta-posterior; intervalo 95 % por aproximación normal',
    sinDatosPropios: intentos === 0,
    nota: intentos === 0 ? 'sin datos propios: se devuelve la previa' : `${exitos} de ${intentos} combinados con la previa`,
  };
}
