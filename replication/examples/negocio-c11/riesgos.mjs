// Gobierno del riesgo (contrato ENG-031). Un registro de riesgos sin dueño ni apetito es
// una lista de preocupaciones. Cada riesgo dice quién responde, cuánto se tolera, qué se
// hace y cuándo se revisó; un riesgo aceptado por encima del apetito lo firma una persona.
// El perfil actual frente al objetivo dice qué mejorar primero, y los proveedores críticos
// y el canal de divulgación se declaran.
const error = (code, message, extra = {}) => Object.assign(new Error(message), { code, ...extra });
const APETITO = { bajo: 4, medio: 9, alto: 16 };
const TRATAMIENTOS = ['mitigar', 'aceptar', 'transferir', 'evitar'];

export function revisarGobierno({ riesgos, perfil, proveedoresCriticos, canalDivulgacion }, { hoy, maxDiasSinRevisar = 180 }) {
  const hallazgos = [];
  for (const r of riesgos) {
    for (const c of ['id', 'descripcion', 'dueno', 'apetito', 'tratamiento', 'revisadoEn'])
      if (!r[c]) throw error('RISK_INCOMPLETE', `Al riesgo ${r.id ?? '?'} le falta ${c}`, { campo: c });
    if (!(r.apetito in APETITO) || !TRATAMIENTOS.includes(r.tratamiento)) throw error('RISK_INCOMPLETE', `Apetito o tratamiento inválido en ${r.id}`);
    const nivel = r.probabilidad * r.impacto;
    if (nivel > APETITO[r.apetito] && r.tratamiento === 'aceptar' && !r.aceptadoPor) hallazgos.push({ riesgo: r.id, problema: 'aceptado-sobre-el-apetito-sin-firma', nivel });
    if (nivel > APETITO[r.apetito] && r.tratamiento !== 'aceptar') hallazgos.push({ riesgo: r.id, problema: 'fuera-de-apetito-en-tratamiento', nivel });
    if ((Date.parse(hoy) - Date.parse(r.revisadoEn)) / 86_400_000 > maxDiasSinRevisar) hallazgos.push({ riesgo: r.id, problema: 'sin-revisar' });
  }
  for (const p of proveedoresCriticos) if (!p.planDeSalida) hallazgos.push({ proveedor: p.nombre, problema: 'sin-plan-de-salida' });
  if (!canalDivulgacion) hallazgos.push({ problema: 'sin-canal-de-divulgacion' });
  const brechas = Object.entries(perfil).map(([funcion, { actual, objetivo }]) => ({ funcion, actual, objetivo, brecha: objetivo - actual }))
    .filter(b => b.brecha > 0).sort((a, b) => b.brecha - a.brecha || a.funcion.localeCompare(b.funcion));
  return { hallazgos, brechas };
}
