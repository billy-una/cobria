// Identidad y sesiones (contrato ENG-029). Un servicio pequeño de cuentas para el taller:
// guarda contraseñas con una derivación lenta, responde igual exista o no la cuenta, limita
// intentos, restablece con un token de un uso y maneja la sesión del navegador con cookie
// segura, rotación al entrar, protección CSRF y cierre que revoca en el servidor.
//
// Solo usa node:crypto (scrypt, randomBytes, timingSafeEqual). No es un proveedor de
// identidad: un producto real con varias aplicaciones, MFA o inicio con cuentas de terceros
// delega en un proveedor OIDC (manual 56).
import { scryptSync, randomBytes, timingSafeEqual, createHash } from 'node:crypto';

const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });
const MINUTO = 60_000;

/** Parámetros versionados: subir el costo crea una versión nueva y las contraseñas viejas se
 *  vuelven a derivar en el siguiente ingreso correcto, sin pedirle nada a la persona. */
export const PARAMETROS = Object.freeze({
  1: Object.freeze({ N: 2 ** 14, r: 8, p: 1, largo: 32 }),
  2: Object.freeze({ N: 2 ** 15, r: 8, p: 1, largo: 32 }),
});
const VIGENTE = 2;

const derivar = (contrasena, sal, version) => {
  const { N, r, p, largo } = PARAMETROS[version];
  return scryptSync(contrasena.normalize('NFC'), sal, largo, { N, r, p, maxmem: 256 * N * r });
};
export function guardarContrasena(contrasena, { version = VIGENTE, sal = randomBytes(16) } = {}) {
  if (typeof contrasena !== 'string' || [...contrasena].length < 12)
    throw error('ID_PASSWORD_WEAK', 'La contraseña necesita al menos 12 caracteres');
  if (!PARAMETROS[version]) throw error('ID_PARAMS_UNKNOWN', `Versión de parámetros desconocida: ${version}`);
  return { version, sal: sal.toString('base64'), huella: derivar(contrasena, sal, version).toString('base64') };
}
function coincide(contrasena, guardada) {
  const esperada = Buffer.from(guardada.huella, 'base64');
  const calculada = derivar(String(contrasena), Buffer.from(guardada.sal, 'base64'), guardada.version);
  return calculada.length === esperada.length && timingSafeEqual(calculada, esperada);
}
const igualesEnTiempoConstante = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
};
const sha256 = texto => createHash('sha256').update(texto).digest('hex');
const normalizarCorreo = correo => String(correo ?? '').trim().toLowerCase().normalize('NFC');

export function crearIdentidad({
  reloj = Date.now, azar = n => randomBytes(n),
  intentosMaximos = 5, ventanaIntentos = 15 * MINUTO,
  inactividad = 30 * MINUTO, duracionMaxima = 12 * 60 * MINUTO, vigenciaRestablecimiento = 30 * MINUTO,
} = {}) {
  const cuentas = new Map(), sesiones = new Map(), fallos = new Map(), restablecimientos = new Map();
  const buzon = []; // Lo que se enviaría por correo; la respuesta HTTP nunca lo incluye.
  // Huella señuelo: entrar con una cuenta inexistente cuesta lo mismo que con una real.
  const senuelo = guardarContrasena('contrasena-senuelo-del-taller');
  const nuevoId = () => azar(32).toString('base64url');
  const LOGIN_FALLIDO = 'Correo o contraseña incorrectos.';

  const crearSesion = (cuentaId) => {
    const ahora = reloj();
    const s = { id: nuevoId(), cuentaId, csrf: nuevoId(), creada: ahora, vista: ahora, revocada: false };
    sesiones.set(s.id, s);
    return { id: s.id, csrf: s.csrf };
  };
  const revocarDeCuenta = cuentaId => { for (const s of sesiones.values()) if (s.cuentaId === cuentaId) s.revocada = true; };

  return {
    registrar({ correo, contrasena }) {
      const clave = normalizarCorreo(correo);
      if (!/^[^@\s]+@[^@\s]+$/.test(clave)) throw error('ID_EMAIL_INVALID', 'Escriba un correo válido');
      if (cuentas.has(clave)) throw error('ID_ACCOUNT_EXISTS', 'Ya existe una cuenta con ese correo');
      cuentas.set(clave, { id: `cuenta-${cuentas.size + 1}`, correo: clave, contrasena: guardarContrasena(contrasena) });
      return { id: cuentas.get(clave).id };
    },

    /** Entrar. Mismo error, mismo mensaje y mismo trabajo exista o no la cuenta. El límite
     *  cuenta por correo, exista o no, para no revelar cuáles existen. Si llega una sesión
     *  anterior (anónima o de otra persona), se revoca y se emite un identificador nuevo. */
    entrar({ correo, contrasena, sesionAnterior }) {
      const clave = normalizarCorreo(correo), ahora = reloj();
      const recientes = (fallos.get(clave) ?? []).filter(t => ahora - t < ventanaIntentos);
      fallos.set(clave, recientes);
      if (recientes.length >= intentosMaximos)
        throw error('ID_LOGIN_LOCKED', 'Demasiados intentos. Espere unos minutos o restablezca su contraseña.', { reintentarEn: recientes[0] + ventanaIntentos - ahora });
      const cuenta = cuentas.get(clave);
      const valida = coincide(contrasena, cuenta?.contrasena ?? senuelo) && Boolean(cuenta);
      if (!valida) { recientes.push(ahora); throw error('ID_LOGIN_FAILED', LOGIN_FALLIDO); }
      fallos.delete(clave);
      if (cuenta.contrasena.version !== VIGENTE) cuenta.contrasena = guardarContrasena(contrasena);
      if (sesionAnterior && sesiones.has(sesionAnterior)) sesiones.get(sesionAnterior).revocada = true;
      return crearSesion(cuenta.id);
    },

    /** Valida la sesión de una petición: existe, no fue revocada, no venció por inactividad
     *  ni por duración máxima. Cada uso válido renueva la inactividad. */
    sesion(id) {
      const s = sesiones.get(id), ahora = reloj();
      if (!s || s.revocada) throw error('ID_SESSION_INVALID', 'Inicie sesión de nuevo');
      if (ahora - s.vista > inactividad || ahora - s.creada > duracionMaxima) {
        s.revocada = true;
        throw error('ID_SESSION_EXPIRED', 'Su sesión venció. Inicie sesión de nuevo.');
      }
      s.vista = ahora;
      return { cuentaId: s.cuentaId, csrf: s.csrf };
    },

    /** Cabecera Set-Cookie: el prefijo __Host- exige Secure, Path=/ y sin Domain. */
    cookie(id) {
      return `__Host-sesion=${id}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${Math.floor(duracionMaxima / 1000)}`;
    },

    /** CSRF: una petición que cambia algo debe traer el token de su sesión y venir del mismo
     *  origen. GET, HEAD y OPTIONS no cambian nada y no lo necesitan. */
    comprobarCsrf({ sesionId, metodo, token, origen, origenPropio }) {
      if (['GET', 'HEAD', 'OPTIONS'].includes(metodo)) return true;
      const s = this.sesion(sesionId);
      if (origen !== undefined && origen !== origenPropio) throw error('ID_CSRF_REJECTED', 'Origen no permitido');
      if (!token || !igualesEnTiempoConstante(token, s.csrf)) throw error('ID_CSRF_REJECTED', 'Falta el token de la sesión');
      return true;
    },

    /** Salir revoca en el servidor: borrar la cookie no basta si alguien la copió. */
    salir(id) { const s = sesiones.get(id); if (s) s.revocada = true; },

    /** Pedir restablecimiento: la respuesta es la misma exista o no la cuenta. El token
     *  viaja solo por el buzón; se guarda su huella, no el token. */
    pedirRestablecimiento({ correo }) {
      const cuenta = cuentas.get(normalizarCorreo(correo));
      if (cuenta) {
        const token = nuevoId();
        restablecimientos.set(sha256(token), { cuentaId: cuenta.id, correo: cuenta.correo, vence: reloj() + vigenciaRestablecimiento, usado: false });
        buzon.push(Object.freeze({ para: cuenta.correo, token }));
      }
      return { mensaje: 'Si el correo tiene una cuenta, le enviamos un enlace para restablecer la contraseña.' };
    },

    /** Restablecer: el token sirve una vez y vence. Al cambiar la contraseña se cierran
     *  todas las sesiones de la cuenta. */
    restablecer({ token, contrasena }) {
      const r = restablecimientos.get(sha256(String(token ?? '')));
      if (!r || r.usado || reloj() > r.vence) throw error('ID_RESET_INVALID', 'El enlace no es válido o ya venció. Pida uno nuevo.');
      const cuenta = cuentas.get(r.correo);
      cuenta.contrasena = guardarContrasena(contrasena);
      r.usado = true;
      fallos.delete(r.correo);
      revocarDeCuenta(r.cuentaId);
      return { cuentaId: r.cuentaId };
    },

    buzon: () => buzon.slice(),
    /** Solo para pruebas: lo que el almacén guarda de una cuenta (nunca la contraseña). */
    guardado: correo => structuredClone(cuentas.get(normalizarCorreo(correo))?.contrasena),
    /** Solo para pruebas: simula una cuenta creada con parámetros viejos. */
    _conParametros(correo, contrasena, version) { cuentas.get(normalizarCorreo(correo)).contrasena = guardarContrasena(contrasena, { version }); },
  };
}
