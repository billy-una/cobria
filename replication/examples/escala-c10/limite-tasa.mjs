// Límite de peticiones compartido (contrato ENG-010). La cuenta vive en un almacén que
// comparten todas las instancias del servicio; si cada instancia contara por su lado,
// con N instancias se permitiría N veces el límite. La identidad es actor y ámbito, nunca
// la IP: en una oficina de guardaparques todos salen por la misma dirección.

// Almacén en memoria con ventanas fijas. Una instalación real usaría un almacén
// compartido con incremento atómico y vencimiento; la interfaz es la misma.
export function crearAlmacenMemoria() {
  const ventanas = new Map();
  return {
    async incrementar(clave, ventana) {
      const k = `${ventana}|${clave}`;
      const v = (ventanas.get(k) ?? 0) + 1;
      ventanas.set(k, v);
      // Se descartan ventanas viejas para que la memoria no crezca sin límite.
      for (const otra of ventanas.keys()) if (Number(otra.split('|')[0]) < ventana - 1) ventanas.delete(otra);
      return v;
    },
  };
}

export function crearLimitador({ almacen, maximo, ventanaMs, reloj = Date.now }) {
  if (!almacen || typeof almacen.incrementar !== 'function')
    throw Object.assign(new Error('Falta el almacén compartido'), { code: 'RATE_STORE_REQUIRED' });
  if (!Number.isSafeInteger(maximo) || maximo < 1 || !Number.isSafeInteger(ventanaMs) || ventanaMs < 1)
    throw Object.assign(new Error('Máximo y ventana deben ser enteros positivos'), { code: 'RATE_CONFIG_INVALID' });
  return {
    // Devuelve si la petición pasa y cuánto esperar si no. Sin actor o ámbito no se cuenta:
    // se rechaza, porque contar por IP mezclaría a personas distintas.
    async comprobar({ actorId, ambito }) {
      if (!actorId || !ambito)
        throw Object.assign(new Error('El límite necesita actor y ámbito'), { code: 'RATE_IDENTITY_REQUIRED' });
      const ahora = reloj(), ventana = Math.floor(ahora / ventanaMs);
      const usadas = await almacen.incrementar(`${ambito}:${actorId}`, ventana);
      const permitido = usadas <= maximo;
      return { permitido, restantes: Math.max(0, maximo - usadas), reintentarEnMs: permitido ? 0 : (ventana + 1) * ventanaMs - ahora };
    },
  };
}
