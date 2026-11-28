// Comprueba los rechazos que el manual 27 publica para los tres cambios del ejercicio.
// Vive fuera de replication/ porque el manifiesto de réplica sellado no debe cambiar.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Observacion} from '../../replication/examples/ecosistema-app/src/domain/observacion.mjs';
import {ObservacionDater} from '../../replication/examples/ecosistema-app/src/infrastructure/data/observacion-dater.mjs';
import {migrarObservacion} from '../../replication/examples/ecosistema-app/src/infrastructure/data/taller-datos.mjs';

const muestra={id:'obs-001',ambito:'reserva-sur',revision:1,especie:'colibri',cantidad:3,observadaEn:'2026-10-17T12:00:00Z'};
const fisico=valores=>new ObservacionDater().haciaFisico(new Observacion(valores));

test('C2 los tres cambios del ejercicio producen los rechazos publicados',()=>{
  const sinAmbito={...muestra};delete sinAmbito.ambito;
  assert.throws(()=>migrarObservacion(fisico({...muestra,especie:'tucan'}),'2026.1'),{codigo:'CAT_CODE_UNKNOWN'});
  assert.throws(()=>fisico(sinAmbito),{codigo:'OBS_SCOPE_REQUIRED'});
  assert.throws(()=>fisico({...muestra,cantidad:0}),{codigo:'OBS_QUANTITY_INVALID'});
  assert.throws(()=>migrarObservacion({...fisico(muestra),g:0},'2026.1'),{codigo:'OBS_QUANTITY_INVALID'});
  const manual=fs.readFileSync(new URL('../../manuales/27-datos-desde-cero.md',import.meta.url),'utf8');
  for(const code of ['CAT_CODE_UNKNOWN','OBS_SCOPE_REQUIRED','OBS_QUANTITY_INVALID'])assert.ok(manual.includes(code),code);
});
