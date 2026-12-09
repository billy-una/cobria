// Dinero (contrato ENG-015). Un monto es un entero en la unidad mínima de su moneda
// (céntimos, centavos) más el código de la moneda. Nunca un número con decimales:
// 0.1 + 0.2 no da 0.3 en coma flotante, y en una caja esa diferencia se acumula.
// El redondeo ocurre en un solo lugar (redondear), el formato visible no cambia el valor
// guardado y los movimientos van a un libro que solo se anexa.

// Decimales de cada moneda según la norma ISO 4217. Didáctico: una instalación real
// carga la tabla completa.
export const MONEDAS = Object.freeze({ CRC: 2, USD: 2, EUR: 2, JPY: 0 });

const error = (code, message) => Object.assign(new Error(message), { code });
const decimalesDe = moneda => {
  if (!Object.hasOwn(MONEDAS, moneda)) throw error('MONEY_CURRENCY_UNKNOWN', `Moneda desconocida: ${moneda}`);
  return MONEDAS[moneda];
};

/** Crea un monto inmutable. `unidades` es un entero en la unidad mínima. */
export function crearMonto(unidades, moneda) {
  decimalesDe(moneda);
  if (!Number.isSafeInteger(unidades))
    throw error('MONEY_NOT_INTEGER', `El monto debe ser un entero en la unidad mínima, no ${unidades}`);
  return Object.freeze({ unidades, moneda });
}

/** Lee lo que escribió una persona, por ejemplo «1250.50». No acepta separadores de miles
 *  ni más decimales de los que tiene la moneda: rechazar es mejor que redondear sin avisar. */
export function desdeTexto(texto, moneda) {
  const decimales = decimalesDe(moneda);
  const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(String(texto).trim());
  if (!m) throw error('MONEY_TEXT_INVALID', `No es un monto: «${texto}». Use punto decimal y sin separadores de miles.`);
  const [, signo, entero, fraccion = ''] = m;
  if (fraccion.length > decimales)
    throw error('MONEY_PRECISION_EXCEEDED', `${moneda} admite ${decimales} decimales; se recibieron ${fraccion.length}.`);
  const unidades = BigInt(entero + fraccion.padEnd(decimales, '0')) * (signo ? -1n : 1n);
  return crearMonto(aEntero(unidades), moneda);
}

function aEntero(valor) {
  if (valor > BigInt(Number.MAX_SAFE_INTEGER) || valor < BigInt(Number.MIN_SAFE_INTEGER))
    throw error('MONEY_OVERFLOW', 'El monto excede el entero seguro');
  return Number(valor);
}

/** Suma montos de la misma moneda. Mezclar monedas sin convertir es un error. */
export function sumar(...montos) {
  if (!montos.length) throw error('MONEY_EMPTY', 'No hay montos que sumar');
  const moneda = montos[0].moneda;
  let total = 0n;
  for (const monto of montos) {
    if (monto.moneda !== moneda) throw error('MONEY_CURRENCY_MISMATCH', `No se suman ${moneda} y ${monto.moneda}`);
    total += BigInt(monto.unidades);
  }
  return crearMonto(aEntero(total), moneda);
}

export const negar = monto => crearMonto(-monto.unidades, monto.moneda);

/** Único punto de redondeo del taller: división entera con «mitad al par» (redondeo
 *  bancario). Una mitad exacta va al número par más cercano, así los redondeos repetidos
 *  no empujan siempre hacia arriba. */
export function redondear(numerador, denominador) {
  if (denominador === 0n) throw error('MONEY_DIVISION_BY_ZERO', 'División entre cero');
  let q = numerador / denominador;
  const r = numerador % denominador;
  if (r === 0n) return q;
  const absR = r < 0n ? -r : r, absD = denominador < 0n ? -denominador : denominador;
  const hacia = (numerador < 0n) !== (denominador < 0n) ? -1n : 1n;
  if (2n * absR > absD || (2n * absR === absD && q % 2n !== 0n)) q += hacia;
  return q;
}

// Un factor decimal escrito como texto («0.15», «512.35») se vuelve una fracción exacta.
// Un número de JavaScript ya pasó por coma flotante, así que solo se acepta texto.
function fraccion(texto, code) {
  const m = typeof texto === 'string' ? /^(\d+)(?:\.(\d+))?$/.exec(texto) : null;
  if (!m) throw error(code, `Factor inválido: «${texto}». Escríbalo como texto decimal, por ejemplo «0.15».`);
  const decimales = (m[2] ?? '').length;
  return { num: BigInt(m[1] + (m[2] ?? '')), den: 10n ** BigInt(decimales) };
}

/** Multiplica por un factor (un descuento, un recargo, una tarifa por noche) y redondea
 *  una sola vez al final. */
export function multiplicar(monto, factor) {
  const { num, den } = fraccion(factor, 'MONEY_FACTOR_INVALID');
  return crearMonto(aEntero(redondear(BigInt(monto.unidades) * num, den)), monto.moneda);
}

/** Convierte con un tipo de cambio que declara de dónde salió y de qué fecha es. El
 *  resultado conserva esa procedencia: sin ella, nadie puede rehacer la cuenta. */
export function convertir(monto, { a, tasa, fuente, fecha }) {
  if (!fuente || !fecha) throw error('MONEY_RATE_SOURCE_REQUIRED', 'El tipo de cambio necesita fuente y fecha');
  const { num, den } = fraccion(tasa, 'MONEY_RATE_INVALID');
  if (num === 0n) throw error('MONEY_RATE_INVALID', 'El tipo de cambio no puede ser cero');
  const desde = decimalesDe(monto.moneda), hasta = decimalesDe(a);
  const unidades = redondear(BigInt(monto.unidades) * num * 10n ** BigInt(hasta), den * 10n ** BigInt(desde));
  return { monto: crearMonto(aEntero(unidades), a), tasa: { desde: monto.moneda, a, tasa, fuente, fecha } };
}

/** Reparte un monto en partes proporcionales a `pesos` sin perder ni inventar céntimos:
 *  ₡100,00 entre tres da 33,34 + 33,33 + 33,33. Los céntimos sobrantes van a las partes
 *  con mayor resto y, si empatan, a las primeras. */
export function repartir(monto, pesos) {
  if (!pesos.length || pesos.some(p => !Number.isSafeInteger(p) || p < 0) || pesos.every(p => p === 0))
    throw error('MONEY_WEIGHTS_INVALID', 'Los pesos deben ser enteros no negativos y alguno mayor que cero');
  const signo = monto.unidades < 0 ? -1n : 1n, total = BigInt(Math.abs(monto.unidades));
  const suma = pesos.reduce((a, p) => a + BigInt(p), 0n);
  const partes = pesos.map((p, i) => ({ i, base: total * BigInt(p) / suma, resto: total * BigInt(p) % suma }));
  let sobrante = total - partes.reduce((a, p) => a + p.base, 0n);
  for (const p of [...partes].sort((x, y) => (y.resto > x.resto ? 1 : y.resto < x.resto ? -1 : x.i - y.i))) {
    if (sobrante === 0n) break;
    p.base += 1n; sobrante -= 1n;
  }
  return partes.map(p => crearMonto(aEntero(p.base * signo), monto.moneda));
}

/** Texto para una pantalla o un tiquete. Solo presenta: nunca se vuelve a leer como dato. */
export function formatear(monto, locale = 'es-CR') {
  const decimales = decimalesDe(monto.moneda);
  const abs = String(Math.abs(monto.unidades)).padStart(decimales + 1, '0');
  const texto = (monto.unidades < 0 ? '-' : '') + (decimales ? `${abs.slice(0, -decimales)}.${abs.slice(-decimales)}` : abs);
  // Intl acepta el decimal como texto, así no pasa por coma flotante.
  return new Intl.NumberFormat(locale, { style: 'currency', currency: monto.moneda,
    minimumFractionDigits: decimales, maximumFractionDigits: decimales }).format(texto);
}

const mismoMovimiento = (a, b) => a.cuenta === b.cuenta && a.concepto === b.concepto && a.revierte === b.revierte
  && a.monto.unidades === b.monto.unidades && a.monto.moneda === b.monto.moneda;

/** Libro de movimientos que solo se anexa. Un movimiento no se edita ni se borra: un
 *  error se corrige con un movimiento que lo revierte, y los dos quedan a la vista. */
export function crearLibro() {
  const movimientos = [], porId = new Map(), revertidos = new Set();
  const anexar = ({ id, cuenta, monto, concepto, revierte }) => {
    if (!id || !cuenta || !concepto) throw error('LEDGER_FIELDS_REQUIRED', 'El movimiento necesita id, cuenta y concepto');
    const nuevo = Object.freeze({ id, cuenta, concepto, revierte, monto: crearMonto(monto?.unidades, monto?.moneda), orden: movimientos.length + 1 });
    const previo = porId.get(id);
    // El mismo id con el mismo contenido es una repetición (un reintento): no se duplica.
    if (previo) {
      if (!mismoMovimiento(previo, nuevo)) throw error('LEDGER_ID_CONFLICT', `El id ${id} ya existe con otro contenido`);
      return { movimiento: previo, repetido: true };
    }
    movimientos.push(nuevo); porId.set(id, nuevo);
    return { movimiento: nuevo, repetido: false };
  };
  return {
    anexar,
    /** Corrige un movimiento anexando su contrario. Solo se revierte una vez. */
    revertir(idOriginal, { id, concepto }) {
      const original = porId.get(idOriginal);
      if (!original) throw error('LEDGER_UNKNOWN', `No existe el movimiento ${idOriginal}`);
      const previo = porId.get(id);
      if (previo?.revierte === idOriginal) return { movimiento: previo, repetido: true };
      if (revertidos.has(idOriginal)) throw error('LEDGER_ALREADY_REVERSED', `${idOriginal} ya fue revertido`);
      const r = anexar({ id, cuenta: original.cuenta, monto: negar(original.monto), concepto, revierte: idOriginal });
      revertidos.add(idOriginal);
      return r;
    },
    movimientos: () => [...movimientos],
    /** Saldo de una cuenta, separado por moneda. */
    saldo(cuenta) {
      const porMoneda = {};
      for (const m of movimientos) if (m.cuenta === cuenta)
        porMoneda[m.monto.moneda] = sumar(porMoneda[m.monto.moneda] ?? crearMonto(0, m.monto.moneda), m.monto);
      return porMoneda;
    },
  };
}
