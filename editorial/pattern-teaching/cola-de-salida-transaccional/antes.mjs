// ANTES: se guarda la medición y LUEGO se envía la alerta; si el envío falla, la alerta se pierde.
export const mediciones = [];

export function registrar(medicion, enviarAlerta) {
  mediciones.push(medicion);           // 1) guardado
  enviarAlerta(medicion);              // 2) si esto falla, nadie se entera del deslizamiento
}
