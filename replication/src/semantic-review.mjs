// Fase 24: revisión semántica de los manifiestos de ingeniería por dos personas y una
// adjudicación. Solo las muestras activas M-02 y M-03 (PC-9 retiró M-01).
const ids=new Set(Array.from({length:8},(_,i)=>`ENG-${String(i+1).padStart(3,'0')}`));
const decisions=new Set(['supported','unsupported','insufficient']);
// PC-9 retiró la muestra M-01 (sistema de terceros). Las demás conservan su código.
export const ACTIVE_SAMPLES=['M-02','M-03'];
export const RETIRED_SAMPLES=['M-01'];

export function validateSemanticReview(record) {
  const errors=[];
  if (record?.schemaVersion!=='1.0.0') errors.push('schemaVersion inválida');
  if (!/^R-[A-Z0-9]{3,12}$/.test(record?.reviewerCode??'')) errors.push('reviewerCode inválido');
  if (!ACTIVE_SAMPLES.includes(record?.sample)) errors.push('muestra inválida');
  if ((record?.conflictStatement??'').length<20) errors.push('declaración de conflicto insuficiente');
  const rows=record?.decisions??[];
  if (rows.length!==8||new Set(rows.map(row=>row.id)).size!==8||rows.some(row=>!ids.has(row.id))) errors.push('se requieren ocho contratos únicos');
  for (const row of rows) {
    if (!decisions.has(row.decision)) errors.push(`${row.id}: decisión inválida`);
    if (!Number.isInteger(row.confidence)||row.confidence<1||row.confidence>5) errors.push(`${row.id}: confianza inválida`);
    if ((row.rationale??'').length<20) errors.push(`${row.id}: justificación insuficiente`);
  }
  if (!['accept-manifest','revise-manifest','reject-manifest'].includes(record?.recommendation)) errors.push('recomendación inválida');
  if (record?.attestation?.type!=='human'||record?.attestation?.independentWork!==true) errors.push('atestación humana independiente requerida');
  return {valid:errors.length===0,errors};
}

// Acuerdo observado y kappa de Cohen entre dos revisores de la misma muestra.
export function agreement(first,second) {
  for (const record of [first,second]) if (!validateSemanticReview(record).valid) throw new Error('Respuesta inválida');
  if (first.sample!==second.sample||first.reviewerCode===second.reviewerCode) throw new Error('Se requieren misma muestra y revisores distintos');
  const a=new Map(first.decisions.map(row=>[row.id,row.decision]));
  const b=new Map(second.decisions.map(row=>[row.id,row.decision]));
  const labels=[...decisions];
  const observed=[...ids].filter(id=>a.get(id)===b.get(id)).length/ids.size;
  const expected=labels.reduce((sum,label)=>sum+([...ids].filter(id=>a.get(id)===label).length/ids.size)*([...ids].filter(id=>b.get(id)===label).length/ids.size),0);
  const kappa=expected===1?1:(observed-expected)/(1-expected);
  return {sample:first.sample,decisions:ids.size,agreement:Number(observed.toFixed(3)),cohenKappa:Number(kappa.toFixed(3)),disagreements:[...ids].filter(id=>a.get(id)!==b.get(id))};
}

// La adjudicación debe ser humana e independiente; se rechazan borradores de IA.
export function validateAdjudication(record) {
  const errors=[];
  if (record?.schemaVersion!=='1.0.0') errors.push('schemaVersion inválida');
  if (!/^A-[A-Z0-9]{3,12}$/.test(record?.adjudicatorCode??'')) errors.push('adjudicatorCode inválido');
  if (/AI|DRAFT/i.test(record?.adjudicatorCode??'')) errors.push('adjudicatorCode reservado para borradores sintéticos');
  if ((record?.conflictStatement??'').length<20) errors.push('declaración de conflicto insuficiente');
  const rows=record?.decisions??[];
  if (rows.length!==ACTIVE_SAMPLES.length||new Set(rows.map(row=>row.sample)).size!==ACTIVE_SAMPLES.length||rows.some(row=>!ACTIVE_SAMPLES.includes(row.sample)||row.contract!=='ENG-007')) errors.push(`se requieren ${ACTIVE_SAMPLES.length} decisiones ENG-007 únicas`);
  for (const row of rows) {
    if (!decisions.has(row.decision)) errors.push(`${row.sample}: decisión inválida`);
    if (!Number.isInteger(row.confidence)||row.confidence<1||row.confidence>5) errors.push(`${row.sample}: confianza inválida`);
    if ((row.rationale??'').length<40) errors.push(`${row.sample}: justificación insuficiente`);
    if (row.addressesBothReviews!==true) errors.push(`${row.sample}: debe abordar ambas revisiones`);
  }
  if (record?.attestation?.type!=='human'||record?.attestation?.independentWork!==true||record?.attestation?.reviewedOriginalEvidence!==true) errors.push('atestación humana independiente requerida');
  if (/generad[ao] por (un sistema de )?IA|no soy una tercera persona humana|borrador[^.]*IA/i.test(record?.conflictStatement??'')) errors.push('la declaración contradice la atestación humana');
  return {valid:errors.length===0,errors};
}
