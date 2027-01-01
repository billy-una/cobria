"""Datos ficticios aislados: probar aceptación no acredita participantes reales."""
import copy
import csv
import io
import json
from pathlib import Path
import tempfile
import unittest
import shutil
import subprocess
import sys
from prepare import screening_sheet
from review import ROOT,load,sha,evaluate,summarize

class ReviewFlow(unittest.TestCase):
    def setUp(self):
        parent=ROOT/'output/review/ep11-tests';parent.mkdir(parents=True,exist_ok=True)
        self.tmp=tempfile.TemporaryDirectory(dir=parent);self.addCleanup(self.tmp.cleanup);self.base=Path(self.tmp.name)
        self.policy=load(ROOT/'editorial/ep11/protocolo.json');self.folder=self.base/'envio';self.folder.mkdir()
        (self.folder/'notas.txt').write_text('FICTICIO: notas unitarias sin participante real.')
        self.data={'schemaVersion':'1.0.0','roundId':self.policy['roundId'],'candidateCommit':self.policy['candidateCommit'],'candidateDigest':self.policy['candidateDigest'],'participantCode':'P-PRUEBA','task':'revision-tecnica','origin':'human','independentWork':True,'conflicts':'Declaración ficticia del fixture, no un revisor real.','consentReference':'REFERENCIA-FICTICIA','startedAt':'2026-11-02T09:00:00-06:00','finishedAt':'2026-11-02T10:00:00-06:00','environment':'Entorno ficticio de prueba unitaria.','assistance':[],'outcome':'completed','steps':['Paso ficticio para comprobar el instrumento.'],'summary':'Resumen ficticio que solo prueba el flujo de aceptación.','observations':[],'evidence':[{'path':'notas.txt','sha256':sha((self.folder/'notas.txt').read_bytes())}],'taskEvidence':{}}
        self.write()
    def write(self):
        (self.folder/'respuesta.json').write_text(json.dumps(self.data,ensure_ascii=False,indent=2)+'\n')
    def decide(self,choice='accept'):
        (self.folder/'acta.txt').write_text('FICTICIO: comprobante unitario, no acreditación humana.')
        self.decision={'roundId':self.policy['roundId'],'actorType':'human','coordinatorCode':'C-PRUEBA','candidateDigest':self.policy['candidateDigest'],'responseSha256':sha((self.folder/'respuesta.json').read_bytes()),'decidedAt':'2026-11-02T11:00:00-06:00','decision':choice,'rationale':'Razón ficticia para verificar recepción y aceptación sin estudio real.','checks':{k:True for k in ['originalsChecked','consentChecked','identityAndConflictsChecked','candidateBytesChecked','independenceChecked']},'verificationRecord':{'path':'acta.txt','sha256':sha((self.folder/'acta.txt').read_bytes())}}
        self.write_decision()
    def write_decision(self):(self.folder/'decision.json').write_text(json.dumps(self.decision))
    def coordination(self,response):
        folder=self.base/'coordinacion';folder.mkdir();(folder/'acta.txt').write_text('FICTICIO: prueba de aceptación de puerta, sin humanos reales.')
        common={'roundId':self.policy['roundId'],'candidateDigest':self.policy['candidateDigest'],'actorType':'human','coordinatorCode':'C-PRUEBA','decidedAt':'2026-11-02T08:00:00-06:00','verificationRecord':{'path':'acta.txt','sha256':sha((folder/'acta.txt').read_bytes())}}
        criterion='Identificar ambigüedades y conservar la evidencia de un recorrido concreto.'
        self.plan={**common,'approved':True,'profiles':'Perfil ficticio para comprobar el contrato de recepción.','custodyAndWithdrawal':'Custodia ficticia solo de fixtures temporales; no hay consentimientos reales.','timeBudgetMinutes':60,'sampleByTask':{'revision-tecnica':1},'acceptanceCriteria':{'revision-tecnica':criterion}}
        self.gates=[{**common,'decidedAt':'2026-11-02T12:00:00-06:00','task':'revision-tecnica','decision':'accept','rationale':'Decisión ficticia del fixture que verifica el recorrido completo de aceptación.','responseSha256s':[response['responseSha256']],'criteriaEvaluated':[criterion],'resolutions':[]}]
        self.save_coordination(folder);return folder
    def save_coordination(self,folder):
        (folder/'plan.json').write_text(json.dumps(self.plan));(folder/'puertas.json').write_text(json.dumps(self.gates))
    def screened_pair(self,other='include'):
        self.data['task']='doble-cribado';self.data['taskEvidence']={'decisions':[{'referenceId':'REF-FICTICIA','decision':'include','reason':'Motivo ficticio de inclusión para probar el instrumento.'}]};self.write();self.decide();first=evaluate(self.folder,self.policy)
        original=self.folder;self.folder=self.base/'otro-envio';shutil.copytree(original,self.folder)
        self.data['participantCode']='P-OTRO';self.data['taskEvidence']['decisions'][0]['decision']=other;self.write();self.decide();second=evaluate(self.folder,self.policy);self.folder=original
        coord=self.coordination(first);criterion='Dos cribados completos e independientes y adjudicación de desacuerdos.'
        self.plan['sampleByTask']={'doble-cribado':2};self.plan['acceptanceCriteria']={'doble-cribado':criterion}
        self.gates[0].update(task='doble-cribado',responseSha256s=[first['responseSha256'],second['responseSha256']],criteriaEvaluated=[criterion]);self.save_coordination(coord)
        return first,second,coord
    def test_received_does_not_mean_accepted(self):
        r=evaluate(self.folder,self.policy);self.assertEqual(r['status'],'received-awaiting-coordinator');self.assertFalse(r['acceptedByCoordinator'])
    def test_accepts_complete_coordinator_record_but_does_not_authenticate_human(self):
        self.decide();r=evaluate(self.folder,self.policy);self.assertTrue(r['acceptedByCoordinator']);self.assertFalse(r['humanIdentityAuthenticatedBySoftware']);self.assertFalse(r['publicationAuthorized'])
    def test_rejects_simulation_even_if_coordinator_accepts(self):
        self.data['origin']='synthetic';self.write();self.decide();self.assertFalse(evaluate(self.folder,self.policy)['acceptedByCoordinator'])
    def test_rejects_ai_even_if_coordinator_accepts(self):
        self.data['origin']='ai';self.write();self.decide();self.assertEqual(evaluate(self.folder,self.policy)['status'],'invalid-decision')
    def test_assisted_human_is_retained_as_assisted(self):
        self.data.update(origin='human-assisted',assistance=['Asistencia ficticia de IA declarada.']);self.write();self.decide();r=evaluate(self.folder,self.policy);self.assertTrue(r['acceptedByCoordinator']);self.assertTrue(r['assisted'])
    def test_other_candidate_rejected(self):
        self.data['candidateDigest']='0'*64;self.write();self.assertEqual(evaluate(self.folder,self.policy)['status'],'invalid')
    def test_modified_attachment_rejected(self):
        (self.folder/'notas.txt').write_text('Modificado');self.assertEqual(evaluate(self.folder,self.policy)['status'],'invalid')
    def test_parent_path_rejected(self):
        self.data['evidence'][0]['path']='../acta.txt';self.write();self.assertEqual(evaluate(self.folder,self.policy)['status'],'invalid')
    def test_symlink_rejected(self):
        (self.folder/'enlace.txt').symlink_to(self.folder/'notas.txt');self.data['evidence'][0]['path']='enlace.txt';self.write();self.assertEqual(evaluate(self.folder,self.policy)['status'],'invalid')
    def test_stale_decision_after_whitespace_change_rejected(self):
        self.decide();p=self.folder/'respuesta.json';p.write_text(p.read_text()+'\n');self.assertEqual(evaluate(self.folder,self.policy)['status'],'invalid-decision')
    def test_boolean_checks_without_original_record_rejected(self):
        self.decide();(self.folder/'acta.txt').unlink();self.assertFalse(evaluate(self.folder,self.policy)['acceptedByCoordinator'])
    def test_rejection_is_preserved(self):
        self.decide('reject');r=evaluate(self.folder,self.policy);self.assertEqual(r['status'],'rejected-by-coordinator');self.assertIn('coordinatorRationale',r)
    def test_abandonment_is_not_deleted(self):
        self.data['outcome']='abandoned';self.write();r=evaluate(self.folder,self.policy);self.assertEqual(r['outcome'],'abandoned')
    def test_no_submissions_means_zero_not_completion(self):
        r=summarize([],self.policy);self.assertEqual(r['submissionsReceived'],0);self.assertFalse(r['gateAcceptanceComplete'])
    def test_individual_acceptance_does_not_complete_study(self):
        self.decide();r=summarize([evaluate(self.folder,self.policy)],self.policy);self.assertFalse(r['gateAcceptanceComplete'])
    def test_accepts_complete_scope_with_plan_originals_and_human_decision_fixture(self):
        self.decide();response=evaluate(self.folder,self.policy);coord=self.coordination(response);r=summarize([response],self.policy,coord);self.assertTrue(r['gateAcceptanceComplete']);self.assertEqual(r['acceptedScope'],['revision-tecnica']);self.assertFalse(r['publicationAuthorized']);self.assertEqual(r['matrix']['accesibilidad']['status'],'pending-human-evaluation')
    def test_plan_after_task_is_not_preregistration(self):
        self.decide();response=evaluate(self.folder,self.policy);coord=self.coordination(response);self.plan['decidedAt']='2026-11-02T09:30:00-06:00';self.save_coordination(coord)
        with self.assertRaisesRegex(ValueError,'posterior'):summarize([response],self.policy,coord)
    def test_gate_cannot_use_other_response_bytes(self):
        self.decide();response=evaluate(self.folder,self.policy);coord=self.coordination(response);self.gates[0]['responseSha256s']=['0'*64];self.save_coordination(coord)
        with self.assertRaisesRegex(ValueError,'originales'):summarize([response],self.policy,coord)
    def test_critical_finding_needs_resolution(self):
        self.data['observations']=[{'location':'Página ficticia 10','expected':'Resultado esperado ficticio','observation':'Hallazgo crítico ficticio del instrumento.','severity':'critical'}];self.write();self.decide();response=evaluate(self.folder,self.policy);coord=self.coordination(response)
        with self.assertRaisesRegex(ValueError,'bloqueante'):summarize([response],self.policy,coord)
    def test_duplicate_submissions_do_not_count_twice(self):
        self.decide();r=evaluate(self.folder,self.policy)
        with self.assertRaisesRegex(ValueError,'repetidas'):summarize([r,copy.deepcopy(r)],self.policy)
    def test_naive_timestamps_rejected(self):
        self.data['startedAt']='2026-11-02T09:00:00';self.write();self.assertEqual(evaluate(self.folder,self.policy)['status'],'invalid')
    def test_impossible_test_counts_rejected(self):
        self.data['task']='transferencia-c2';self.data['taskEvidence']={'implementationCommit':'1'*40,'testsPassed':20,'testsTotal':10,'questionsToAuthor':0,'interpretationErrors':0};self.write();self.assertEqual(evaluate(self.folder,self.policy)['status'],'invalid')
    def test_double_screening_requires_two_people(self):
        first,second,coord=self.screened_pair();self.plan['sampleByTask']['doble-cribado']=1;self.save_coordination(coord)
        with self.assertRaisesRegex(ValueError,'dos personas'):summarize([first,second],self.policy,coord)
    def test_accepts_two_agreeing_screenings(self):
        first,second,coord=self.screened_pair();self.assertTrue(summarize([first,second],self.policy,coord)['gateAcceptanceComplete'])
    def test_disagreeing_screenings_require_adjudication(self):
        first,second,coord=self.screened_pair('exclude')
        with self.assertRaisesRegex(ValueError,'adjudicación'):summarize([first,second],self.policy,coord)
    def test_uncertain_screening_is_not_automatic_agreement(self):
        first,second,coord=self.screened_pair('uncertain')
        with self.assertRaisesRegex(ValueError,'adjudicación'):summarize([first,second],self.policy,coord)
    def test_adjudication_preserves_original_disagreement(self):
        first,second,coord=self.screened_pair('exclude');proof=coord/'adjudicacion.txt';proof.write_text('FICTICIO: acta de adjudicación solo del instrumento.')
        self.gates[0]['adjudications']=[{'referenceId':'REF-FICTICIA','decision':'include','rationale':'Motivo ficticio suficientemente detallado para comprobar la adjudicación.','evidence':{'path':proof.name,'sha256':sha(proof.read_bytes())}}];self.save_coordination(coord)
        result=summarize([first,second],self.policy,coord);self.assertTrue(result['gateAcceptanceComplete']);self.assertEqual([r['screeningDecisions'][0]['decision'] for r in result['submissions']],['include','exclude'])
    def test_coordinator_transcription_preserves_original_document(self):
        self.data['recordPreparation']={'method':'coordinator-transcription','originalDocument':self.data['evidence'][0]};self.write();self.decide();self.assertTrue(evaluate(self.folder,self.policy)['acceptedByCoordinator'])
    def test_transcription_without_original_rejected(self):
        self.data['recordPreparation']={'method':'coordinator-transcription','originalDocument':{'path':'ausente.txt','sha256':'0'*64}};self.write();self.assertEqual(evaluate(self.folder,self.policy)['status'],'invalid')
    def test_cli_never_overwrites_an_original(self):
        original=self.folder/'respuesta.json';before=original.read_bytes()
        run=subprocess.run([sys.executable,str(ROOT/'editorial/ep11/review.py'),'recibir','--submission',str(self.folder),'--output',str(original)],capture_output=True)
        self.assertNotEqual(run.returncode,0);self.assertEqual(original.read_bytes(),before)


# Hoja de cribado: una fila por referencia, sin decisiones rellenadas.
class ScreeningSheetTests(unittest.TestCase):
    def test_lists_every_reference_without_decisions(self):
        text=(ROOT/'referencias.bib').read_text();rows=list(csv.DictReader(io.StringIO(screening_sheet(text).decode('utf-8-sig'))))
        self.assertEqual(len(rows),sum(line.startswith('@') for line in text.splitlines()))
        self.assertTrue(all(r['titulo'] and r['enlace'].startswith('http') and not r['decision'] and not r['reason'] for r in rows))

    def test_rejects_repeated_or_unlinked_reference(self):
        entry='@book{a,\n title = {Un {SQL} anidado},\n url = {https://example.org}\n}\n'
        self.assertIn('Un SQL anidado',screening_sheet(entry).decode())
        with self.assertRaises(ValueError):screening_sheet(entry+entry)
        with self.assertRaises(ValueError):screening_sheet('@book{a,\n title = {Sin enlace}\n}\n')


if __name__=='__main__':unittest.main()
