// Fase 28: formularios de revisión dimensional para dos revisores independientes.
// Cada formulario cubre 2 muestras × 8 contratos × 3 dimensiones = 48 decisiones.
import crypto from 'node:crypto';

const decisions = new Set(['supported', 'unsupported', 'insufficient']);

// Un formulario en blanco por revisor; decisión, confianza y atestación quedan vacías.
export function buildDimensionalReviewForms({ rubric, samples, reviewers = ['R-A', 'R-B'] }) {
  if (!Array.isArray(rubric?.contracts) || rubric.contracts.length !== 8) throw new Error('rúbrica incompleta');
  // PC-9 retiró la muestra M-01 (sistema de terceros); quedan M-02 y M-03.
  if (!Array.isArray(samples) || samples.length !== 2) throw new Error('se requieren dos muestras');
  if (new Set(reviewers).size !== 2) throw new Error('se requieren dos revisores distintos');
  return reviewers.map(reviewer => ({
    schemaVersion: '1.0.0',
    phase: 28,
    reviewer,
    type: null,
    independentWork: null,
    conflictOfInterest: null,
    status: 'blank-independent-review',
    samples: samples.map(sample => ({
      sample: sample.code,
      contracts: rubric.contracts.map(contract => ({
        id: contract.id,
        dimensions: contract.dimensions.map(dimension => ({
          id: dimension.id,
          criterion: dimension.criterion,
          insufficientExample: dimension.insufficient,
          evidence: sample.evidenceByContract[contract.id] ?? [],
          decision: null,
          confidence: null,
          rationale: ''
        }))
      }))
    })),
    attestation: null
  }));
}

// Un formulario en blanco debe seguir vacío y no revelar la identidad de los
// sistemas revisados (remotos, commits ni nombres).
export function validateBlankDimensionalReviewForm(form) {
  const errors = [];
  if (form?.phase !== 28 || form?.status !== 'blank-independent-review') errors.push('formulario o estado inválido');
  if (form?.type !== null || form?.independentWork !== null || form?.attestation !== null) errors.push('la atestación debe permanecer vacía');
  const dimensions = (form?.samples ?? []).flatMap(sample => (sample.contracts ?? []).flatMap(contract => contract.dimensions ?? []));
  if ((form?.samples ?? []).length !== 2 || dimensions.length !== 48) errors.push('se requieren dos muestras y 48 dimensiones');
  if (dimensions.some(item => item.decision !== null || item.confidence !== null || item.rationale !== '')) errors.push('el formulario contiene respuestas precargadas');
  const serialized = JSON.stringify(form);
  if (/github\.com|crmhotel|bshandball|expectedCommit|expectedRemote/i.test(serialized)) errors.push('el formulario filtra identidad de proyecto');
  return { valid: errors.length === 0, errors, summary: { dimensions: dimensions.length } };
}

// Completo: persona independiente, conflicto declarado, y por cada dimensión decisión,
// confianza de 1 a 5 y justificación de al menos 20 caracteres.
export function validateCompletedDimensionalReviewForm(form) {
  const errors = [];
  const dimensions = (form?.samples ?? []).flatMap(sample => (sample.contracts ?? []).flatMap(contract => contract.dimensions ?? []));
  if (form?.type !== 'human' || form?.independentWork !== true) errors.push('se requiere atestación humana e independiente');
  if (typeof form?.conflictOfInterest !== 'boolean') errors.push('debe declararse conflicto de interés');
  if (!form?.attestation || form.attestation.length < 20) errors.push('atestación insuficiente');
  for (const item of dimensions) {
    if (!decisions.has(item.decision)) errors.push(`${item.id}: decisión inválida`);
    if (!Number.isInteger(item.confidence) || item.confidence < 1 || item.confidence > 5) errors.push(`${item.id}: confianza inválida`);
    if (!item.rationale || item.rationale.length < 20) errors.push(`${item.id}: justificación insuficiente`);
  }
  return { valid: errors.length === 0, errors };
}

// Nombre neutro para un fragmento de evidencia, con su huella.
export function evidenceAlias(sample, contract, index, excerpt) {
  const digest = crypto.createHash('sha256').update(excerpt).digest('hex');
  return { source: `${sample}-${contract}-${index + 1}`, excerpt, sha256: digest };
}
