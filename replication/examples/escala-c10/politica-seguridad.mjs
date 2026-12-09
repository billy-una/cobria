// Política de seguridad por ambiente (contrato ENG-012): MFA de administradores,
// rotación de secretos, puerta de dependencias, atestación de la app donde exista y
// prueba de intrusión. La declaración nombra secretos y fechas, nunca sus valores.

const DIA_MS = 86_400_000;
const SEVERIDADES = ['info', 'low', 'moderate', 'high', 'critical'];
const fecha = texto => (/^\d{4}-\d{2}-\d{2}$/.test(texto ?? '') ? Date.parse(`${texto}T00:00:00Z`) : NaN);

// Revisa la declaración de cada ambiente con la fecha de revisión que trae el archivo,
// para que el resultado sea el mismo cada vez que se ejecuta.
export function evaluarPolitica(declaracion) {
  const hoy = fecha(declaracion?.fechaRevision);
  if (Number.isNaN(hoy)) throw Object.assign(new Error('Falta fechaRevision AAAA-MM-DD'), { code: 'POLICY_DATE_INVALID' });
  const porAmbiente = {};
  const pendientesExternos = [];
  for (const [ambiente, d] of Object.entries(declaracion.ambientes ?? {})) {
    const hallazgos = [];
    const agregar = (code, detalle) => hallazgos.push({ code, detalle });
    if (d.mfaAdministradores !== true) agregar('POLICY_MFA_REQUIRED', 'Los administradores deben usar MFA.');
    for (const s of d.secretos ?? []) {
      // Un valor dentro de la declaración ya es una fuga: el archivo vive en el repositorio.
      if ('valor' in s) agregar('POLICY_SECRET_VALUE_FORBIDDEN', s.nombre);
      const rotado = fecha(s.rotadoEl);
      if (Number.isNaN(rotado) || !Number.isSafeInteger(s.diasMaximos)) agregar('POLICY_SECRET_DATE_INVALID', s.nombre);
      else if ((hoy - rotado) / DIA_MS > s.diasMaximos)
        agregar('POLICY_SECRET_ROTATION_OVERDUE', `${s.nombre}: ${Math.floor((hoy - rotado) / DIA_MS)} días, máximo ${s.diasMaximos}.`);
    }
    if (d.dependencias?.puerta !== true || !SEVERIDADES.includes(d.dependencias?.umbral))
      agregar('POLICY_DEPENDENCY_GATE_MISSING', 'La auditoría de dependencias debe bloquear la publicación.');
    // La atestación solo existe para apps móviles o de escritorio con ese servicio; si
    // no aplica se declara así, y si aplica tiene que estar activa.
    if (d.atestacion?.aplica === true && d.atestacion?.activa !== true)
      agregar('POLICY_ATTESTATION_INACTIVE', 'La atestación aplica pero no está activa.');
    // La prueba de intrusión la hace alguien externo: no es un error del código, pero
    // tampoco se da por hecha. Queda listada hasta que haya evidencia, salvo en un
    // ambiente que la declara como no aplicable (por ejemplo, desarrollo local).
    const intrusion = d.pruebaIntrusion ?? {};
    const hecha = intrusion.estado === 'realizada' && Boolean(intrusion.evidencia);
    if (intrusion.estado !== 'no-aplica' && !hecha)
      pendientesExternos.push({ ambiente, pendiente: 'prueba de intrusión externa' });
    porAmbiente[ambiente] = { ok: hallazgos.length === 0, hallazgos };
  }
  return { ok: Object.values(porAmbiente).every(a => a.ok), porAmbiente, pendientesExternos };
}

// Puerta de dependencias sobre el informe de `npm audit --json`: falla si hay alguna
// vulnerabilidad en el umbral o por encima.
export function evaluarAuditoria(informe, umbral = 'high') {
  const conteo = informe?.metadata?.vulnerabilities;
  if (!conteo || !SEVERIDADES.includes(umbral))
    throw Object.assign(new Error('Informe de auditoría inválido'), { code: 'DEPENDENCY_REPORT_INVALID' });
  const bloqueantes = SEVERIDADES.slice(SEVERIDADES.indexOf(umbral)).reduce((t, s) => t + (conteo[s] ?? 0), 0);
  return { ok: bloqueantes === 0, umbral, bloqueantes, ...(bloqueantes ? { code: 'DEPENDENCY_GATE_FAILED' } : {}) };
}
