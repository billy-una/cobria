// DESPUÉS: identidad opaca dentro del ámbito; la ubicación es un atributo que cambia.
const camaras = new Map();
let siguiente = 91;

export function instalar(ambito, ubicacion) {
  const camaraId = `cam-${String(siguiente++).padStart(4, '0')}`;   // no dice nada del lugar
  camaras.set(`${ambito}/${camaraId}`, { camaraId, ambito, ubicacion, historial: [ubicacion] });
  return camaraId;
}

export function mover(ambito, camaraId, ubicacionNueva) {
  const camara = camaras.get(`${ambito}/${camaraId}`);
  if (!camara) throw new Error('CAMERA_UNKNOWN');
  if (camara.ubicacion === ubicacionNueva) throw new Error('NO_IDENTITY_CHANGE');   // no hay cambio que registrar
  camara.ubicacion = ubicacionNueva;
  camara.historial.push(ubicacionNueva);
  return { camaraId, ubicacion: ubicacionNueva, identidadCambio: false };
}

export const buscar = (ambito, camaraId) => camaras.get(`${ambito}/${camaraId}`);
