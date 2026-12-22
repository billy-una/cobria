// Pronóstico de demanda (contrato ENG-025). ¿Cuántos visitantes llegarán la próxima semana?
// Un pronóstico solo vale si supera a una regla ingenua («igual que el mismo día de la semana
// pasada»), si se validó en el tiempo (entrenar con el pasado y probar con lo que vino
// después, nunca al azar), si publica su intervalo y si se niega a pronosticar más lejos de
// lo que se validó. Series cortas y sintéticas: es un taller, no un sistema de pronóstico.
const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });
const media = v => v.reduce((s, x) => s + x, 0) / v.length;

/** Ingenuo: mañana igual que el último día observado. */
export const ingenuo = { nombre: 'ingenuo', ajustar: serie => ({ predecir: () => serie.at(-1).personas }) };

/** Ingenuo estacional: igual que el mismo día de la semana anterior. */
export const estacional = {
  nombre: 'estacional',
  ajustar: serie => ({ predecir: (dia) => {
    let d = dia - 7;
    while (d > serie.at(-1).dia) d -= 7;
    return serie.find(o => o.dia === d).personas;
  } }),
};

/** Media global: ignora el fin de semana. Sirve de ejemplo de modelo que no supera la base. */
export const mediaGlobal = { nombre: 'media-global', ajustar: serie => { const m = media(serie.map(o => o.personas)); return { predecir: () => m }; } };

// Mínimos cuadrados con ecuaciones normales y eliminación de Gauss (pocas variables).
function minimosCuadrados(filas, y) {
  const k = filas[0].length;
  const A = Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => filas.reduce((s, f) => s + f[i] * f[j], 0)));
  const b = Array.from({ length: k }, (_, i) => filas.reduce((s, f, n) => s + f[i] * y[n], 0));
  for (let c = 0; c < k; c++) {
    let p = c; for (let r = c + 1; r < k; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
    if (Math.abs(A[c][c]) < 1e-12) throw error('FORECAST_SINGULAR', 'Las variables son redundantes: no hay una solución única');
    for (let r = c + 1; r < k; r++) { const f = A[r][c] / A[c][c]; for (let j = c; j < k; j++) A[r][j] -= f * A[c][j]; b[r] -= f * b[c]; }
  }
  const x = Array(k).fill(0);
  for (let c = k - 1; c >= 0; c--) x[c] = (b[c] - A[c].slice(c + 1).reduce((s, a, j) => s + a * x[c + 1 + j], 0)) / A[c][c];
  return x;
}

const finDeSemana = dia => (dia - 1) % 7 >= 5;

/** Regresión lineal con tendencia y fin de semana: personas ≈ a + b·día + c·finDeSemana. */
export const regresion = {
  nombre: 'regresion',
  ajustar(serie) {
    const [a, b, c] = minimosCuadrados(serie.map(o => [1, o.dia, finDeSemana(o.dia) ? 1 : 0]), serie.map(o => o.personas));
    return { coeficientes: { intercepto: a, tendencia: b, finDeSemana: c }, predecir: dia => a + b * dia + c * (finDeSemana(dia) ? 1 : 0) };
  },
};

/** Validación con origen móvil: para cada origen, se ajusta con los días anteriores y se
 *  pronostican los `horizonte` siguientes. Devuelve el error absoluto medio y los errores. */
export function validarEnElTiempo(serie, modelo, { inicio = 28, horizonte = 7 } = {}) {
  if (serie.length < inicio + horizonte) throw error('FORECAST_SERIES_TOO_SHORT', `Se necesitan al menos ${inicio + horizonte} días`);
  const errores = [];
  for (let origen = inicio; origen + horizonte <= serie.length; origen += horizonte) {
    const ajustado = modelo.ajustar(serie.slice(0, origen));
    for (const o of serie.slice(origen, origen + horizonte)) errores.push(o.personas - ajustado.predecir(o.dia));
  }
  return { modelo: modelo.nombre, mae: media(errores.map(Math.abs)), errores, horizonte };
}

/** Adopta un modelo solo si su error en el tiempo es menor que el de la línea base. */
export function compararConBase(serie, modelo, base = estacional, opciones) {
  const m = validarEnElTiempo(serie, modelo, opciones), l = validarEnElTiempo(serie, base, opciones);
  if (!(m.mae < l.mae)) throw error('FORECAST_NOT_BETTER_THAN_BASELINE', `${m.modelo} no supera a ${l.modelo}: ${m.mae.toFixed(2)} frente a ${l.mae.toFixed(2)}`, { mae: m.mae, maeBase: l.mae });
  return { modelo: m, base: l, mejora: 1 - m.mae / l.mae };
}

const cuantil = (v, p) => { const o = [...v].sort((a, b) => a - b), i = (o.length - 1) * p, lo = Math.floor(i); return o[lo] + (o[Math.ceil(i)] - o[lo]) * (i - lo); };

/** Pronostica con intervalo empírico: los errores de la validación dicen cuánto se equivoca
 *  el modelo. Se niega a ir más lejos que el horizonte validado. */
export function pronosticar(serie, modelo, { dias, nivel = 0.9, validacion }) {
  const ultimo = serie.at(-1).dia;
  const v = validacion ?? validarEnElTiempo(serie, modelo);
  const fuera = dias.filter(d => d <= ultimo || d > ultimo + v.horizonte);
  if (fuera.length) throw error('FORECAST_OUT_OF_RANGE', `Solo se pronostican los ${v.horizonte} días siguientes al ${ultimo}`, { fuera });
  const ajustado = modelo.ajustar(serie);
  const abajo = cuantil(v.errores, (1 - nivel) / 2), arriba = cuantil(v.errores, 1 - (1 - nivel) / 2);
  return dias.map(dia => {
    const valor = ajustado.predecir(dia);
    return { dia, valor, inferior: Math.max(0, valor + abajo), superior: valor + arriba, nivel, modelo: modelo.nombre };
  });
}

/** Cuando llega el dato real, se registra el error y si cayó dentro del intervalo. */
export function crearBitacoraPronostico() {
  const registros = new Map();
  return {
    registrar(pronosticos) { for (const p of pronosticos) registros.set(p.dia, { ...p, real: null }); },
    llegaDato(dia, real) {
      const r = registros.get(dia);
      if (!r) throw error('FORECAST_NOT_REGISTERED', `No hubo pronóstico para el día ${dia}`);
      Object.assign(r, { real, error: real - r.valor, dentro: real >= r.inferior && real <= r.superior });
      return { ...r };
    },
    resumen() {
      const con = [...registros.values()].filter(r => r.real !== null);
      return { pronosticos: registros.size, conDato: con.length, mae: con.length ? media(con.map(r => Math.abs(r.error))) : null,
        cobertura: con.length ? con.filter(r => r.dentro).length / con.length : null };
    },
  };
}
