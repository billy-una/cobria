"""Recepción local de revisiones EP11. No autentica personas ni ejecuta evidencias."""
import argparse
from datetime import datetime
import hashlib
import json
from pathlib import Path
import re
import zipfile

ROOT=Path(__file__).resolve().parents[2]
TASKS={'revision-tecnica','revision-editorial','transferencia-c2','replica-externa','doble-cribado','accesibilidad'}
ORIGINS={'human','human-assisted','ai','synthetic'}
MAX_FILE=20*1024**2
MAX_TOTAL=50*1024**2


# Utilidades: huella, lectura JSON, texto no vacío y huella hexadecimal válida.
def sha(data):return hashlib.sha256(data).hexdigest()
def load(path):return json.loads(path.read_text())
def text(value,minimum=1):return isinstance(value,str) and len(value.strip())>=minimum
def hash_ok(value):return isinstance(value,str) and re.fullmatch('[0-9a-f]{64}',value) is not None

# Fecha ISO 8601 obligatoria y con zona horaria.
def timestamp(value):
    if not text(value):raise ValueError('Fecha ausente.')
    date=datetime.fromisoformat(value.replace('Z','+00:00'))
    if date.tzinfo is None:raise ValueError('La fecha debe indicar zona horaria.')
    return date


# Abre un archivo del envío solo si su nombre es relativo, sin enlaces simbólicos, dentro
# de la carpeta, de 20 MiB o menos y sin aspecto de secreto (.env, .key, .pem…).
def private_file(base,name):
    if not text(name) or '\\' in name or Path(name).is_absolute() or any(p in {'','.','..'} for p in name.split('/')):raise ValueError('Ruta de evidencia inválida.')
    file=base/name
    if any(p.is_symlink() for p in [file,*file.parents]):raise ValueError('No se admiten enlaces en evidencias.')
    if not file.resolve().is_relative_to(base.resolve()) or not file.is_file():raise ValueError('Evidencia fuera del envío o ausente.')
    if file.stat().st_size>MAX_FILE:raise ValueError('Evidencia mayor de 20 MiB.')
    if file.name.startswith('.env') or file.suffix.lower() in {'.key','.pem','.pfx','.p12'}:raise ValueError('Archivo sensible rechazado.')
    return file


# Valida respuesta.json contra protocolo.json: versión del formulario, ronda y
# candidata, código de participante, tarea y campos obligatorios de cada tarea.
def response_errors(data,policy):
    if not isinstance(data,dict):return ['La respuesta debe ser un objeto JSON.']
    errors=[]
    if data.get('schemaVersion')!='1.0.0':errors.append('Versión de formulario no admitida.')
    if data.get('roundId')!=policy['roundId'] or data.get('candidateCommit')!=policy['candidateCommit'] or data.get('candidateDigest')!=policy['candidateDigest']:errors.append('Respuesta de otra ronda o de otros bytes.')
    if not re.fullmatch('P-[A-Z0-9-]{3,30}',str(data.get('participantCode',''))):errors.append('Código de participante inválido.')
    if data.get('task') not in TASKS:errors.append('Tarea no admitida.')
    if data.get('origin') not in ORIGINS:errors.append('Origen no declarado.')
    if data.get('outcome') not in {'completed','abandoned','blocked'}:errors.append('Resultado de tarea no declarado.')
    if not text(data.get('summary'),20) or not text(data.get('environment'),10):errors.append('Resumen o entorno insuficiente.')
    for field in ['conflicts','consentReference']:
        if not text(data.get(field),5):errors.append('Falta '+field)
    if type(data.get('independentWork')) is not bool:errors.append('Independencia no declarada.')
    if not isinstance(data.get('assistance'),list) or any(not text(a,5) for a in data.get('assistance',[])):errors.append('Asistencia mal declarada.')
    if data.get('origin')=='human-assisted' and not data.get('assistance'):errors.append('Origen asistido sin asistencia descrita.')
    if data.get('origin')=='human' and data.get('assistance'):errors.append('Debe declarar origen human-assisted si recibió asistencia.')
    if not isinstance(data.get('steps'),list) or not data['steps'] or any(not text(s,5) for s in data.get('steps',[])):errors.append('Faltan pasos realizados.')
    try:
        if timestamp(data.get('finishedAt'))<timestamp(data.get('startedAt')):errors.append('Fin anterior al inicio.')
    except (ValueError,TypeError):errors.append('Fechas incompletas o sin zona horaria.')
    observations=data.get('observations')
    if not isinstance(observations,list):errors.append('Observaciones no declaradas; puede usar una lista vacía.')
    else:
        for row in observations:
            if not isinstance(row,dict) or not all(text(row.get(k),5) for k in ['location','observation','expected']) or row.get('severity') not in {'critical','major','minor','editorial','positive'}:errors.append('Hallazgo incompleto.')
    evidence=data.get('evidence')
    if not isinstance(evidence,list) or not evidence:errors.append('Faltan originales de evidencia.')
    elif any(not isinstance(e,dict) or not text(e.get('path')) or not hash_ok(e.get('sha256')) for e in evidence):errors.append('Referencia de evidencia inválida.')
    metrics=data.get('taskEvidence',{})
    if not isinstance(metrics,dict):errors.append('Evidencia de tarea inválida.');metrics={}
    if data.get('task')=='transferencia-c2':
        if not re.fullmatch('[0-9a-f]{40}',str(metrics.get('implementationCommit',''))):errors.append('Falta SHA de implementación C2.')
        passed,total=metrics.get('testsPassed'),metrics.get('testsTotal')
        if type(passed) is not int or type(total) is not int or total<1 or not 0<=passed<=total:errors.append('Conteo de conformidad inválido.')
        if any(type(metrics.get(k)) is not int or metrics[k]<0 for k in ['questionsToAuthor','interpretationErrors']):errors.append('Faltan métricas de transferencia.')
    if data.get('task')=='replica-externa':
        commands=metrics.get('commands')
        if not isinstance(commands,list) or not commands or any(not isinstance(c,dict) or not text(c.get('command')) or type(c.get('exitCode')) is not int for c in commands):errors.append('Faltan comandos y salidas de réplica.')
        if not text(metrics.get('hardware'),5) or metrics.get('sourceCommit')!=policy['candidateCommit']:errors.append('Falta equipo o la fuente de réplica no corresponde a la candidata.')
    if data.get('task')=='doble-cribado':
        decisions=metrics.get('decisions')
        if not isinstance(decisions,list) or not decisions or any(not isinstance(d,dict) or not text(d.get('referenceId')) or d.get('decision') not in {'include','exclude','uncertain'} or not text(d.get('reason'),10) for d in decisions):errors.append('Cribado sin decisiones y razones por referencia.')
        elif len(decisions)!=len({d['referenceId'] for d in decisions}):errors.append('Referencias duplicadas en un mismo cribado.')
    if data.get('task')=='accesibilidad' and not text(metrics.get('assistiveTechnology'),5):errors.append('Indique tecnología de apoyo o teclado únicamente.')
    return errors


# Cada evidencia declarada existe una sola vez, tiene la huella declarada y el total
# del envío no supera 50 MiB.
def verify_evidence(base,rows):
    total=0;seen=set()
    for row in rows:
        if row['path'] in seen:raise ValueError('Evidencia duplicada.')
        seen.add(row['path']);file=private_file(base,row['path']);total+=file.stat().st_size
        if total>MAX_TOTAL:raise ValueError('El envío supera 50 MiB.')
        if sha(file.read_bytes())!=row['sha256']:raise ValueError('Huella de evidencia distinta: '+row['path'])


# Evalúa una carpeta de envío y devuelve su informe. Nunca acepta por sí misma: la
# aceptación la marca una persona coordinadora (acceptedByCoordinator).
def evaluate(folder,policy):
    source=private_file(folder,'respuesta.json');raw=source.read_bytes();data=json.loads(raw)
    if not isinstance(data,dict):raise ValueError('La respuesta debe ser un objeto JSON.')
    errors=response_errors(data,policy)
    if not errors:
        try:
            verify_evidence(folder,data['evidence'])
            preparation=data.get('recordPreparation')
            if preparation is not None:
                if not isinstance(preparation,dict) or preparation.get('method')!='coordinator-transcription':raise ValueError('Preparación administrativa no declarada correctamente.')
                original=preparation.get('originalDocument',{})
                if not isinstance(original,dict) or not hash_ok(original.get('sha256')):raise ValueError('Transcripción sin original verificable.')
                verify_evidence(folder,[original])
        except (ValueError,KeyError,TypeError) as error:errors.append(str(error))
    report={'roundId':policy['roundId'],'candidateCommit':policy['candidateCommit'],'candidateDigest':policy['candidateDigest'],'responseSha256':sha(raw),'participantCode':data.get('participantCode'),'task':data.get('task'),'origin':data.get('origin'),'independentWorkDeclared':data.get('independentWork'),'assisted':bool(data.get('assistance')),'startedAt':data.get('startedAt'),'finishedAt':data.get('finishedAt'),'outcome':data.get('outcome'),'status':'invalid' if errors else 'received-awaiting-coordinator','errors':errors,'humanIdentityAuthenticatedBySoftware':False,'independenceProvenBySoftware':False,'acceptedByCoordinator':False,'publicationAuthorized':False}
    decision_file=folder/'decision.json'
    if errors or not decision_file.exists():return report
    decision_raw=private_file(folder,'decision.json').read_bytes();decision=json.loads(decision_raw);report['decisionSha256']=sha(decision_raw)
    if not isinstance(decision,dict):raise ValueError('La decisión debe ser un objeto JSON.')
    if decision.get('responseSha256')!=report['responseSha256'] or decision.get('candidateDigest')!=policy['candidateDigest']:errors.append('Decisión de otros bytes.')
    if not re.fullmatch('C-[A-Z0-9-]{3,30}',str(decision.get('coordinatorCode',''))) or not text(decision.get('rationale'),20):errors.append('Responsable o justificación de decisión incompletos.')
    if decision.get('decision') not in {'accept','request-changes','reject'}:errors.append('Decisión no admitida.')
    if decision.get('actorType')!='human':errors.append('La decisión formal requiere un responsable humano declarado.')
    try:
        if timestamp(decision.get('decidedAt'))<timestamp(data.get('finishedAt')):errors.append('Decisión anterior a la respuesta.')
    except (ValueError,TypeError):errors.append('Fecha de decisión inválida.')
    proof=decision.get('verificationRecord',{})
    if not isinstance(proof,dict):proof={}
    try:
        if not hash_ok(proof.get('sha256')):raise ValueError('Falta huella de comprobante de coordinación.')
        verify_evidence(folder,[proof])
    except (ValueError,KeyError,TypeError) as error:errors.append(str(error))
    if decision.get('decision')=='accept':
        if data.get('origin') not in {'human','human-assisted'}:errors.append('IA o simulación no cuentan como revisión humana.')
        checks=decision.get('checks',{})
        if not isinstance(checks,dict) or not all(checks.get(k) is True for k in ['originalsChecked','consentChecked','identityAndConflictsChecked','candidateBytesChecked']):errors.append('Comprobaciones humanas de aceptación incompletas.')
        if data.get('independentWork') is True and checks.get('independenceChecked') is not True:errors.append('Independencia declarada sin comprobación de coordinación.')
    if errors:report['status']='invalid-decision';return report
    report['coordinatorDecision']=decision['decision'];report['coordinatorRationale']=decision['rationale']
    report['status']={'accept':'accepted-by-coordinator','request-changes':'changes-requested','reject':'rejected-by-coordinator'}[decision['decision']]
    report['acceptedByCoordinator']=decision['decision']=='accept'
    if data['task']=='doble-cribado':report['screeningDecisions']=data['taskEvidence']['decisions']
    # La aceptación de recepción no cierra hallazgos, retests ni el estudio completo.
    report['findings']=[{'index':i+1,'severity':f['severity'],'status':'open','location':f['location']} for i,f in enumerate(data['observations'])]
    return report


# Matriz por tarea: recibidas y aceptadas. Rechaza entregas repetidas del mismo
# participante y tarea. Con carpeta de coordinación aplica las decisiones del gate.
def summarize(reports,policy,coordination=None):
    accepted=[r for r in reports if r.get('acceptedByCoordinator')]
    duplicates={(r.get('participantCode'),r.get('task')) for r in reports if r.get('participantCode') and r.get('task') in TASKS and sum(x.get('participantCode')==r.get('participantCode') and x.get('task')==r.get('task') for x in reports)>1}
    if duplicates:raise ValueError('Hay entregas repetidas del mismo participante y tarea; adjudique versión vigente sin borrar originales.')
    matrix={task:{'received':sum(r.get('task')==task for r in reports),'acceptedByCoordinator':sum(r.get('task')==task for r in accepted),'assisted':sum(r.get('task')==task and r.get('assisted') for r in accepted),'status':'pending-human-evaluation'} for task in sorted(TASKS)}
    result={'phase':'EP11','roundId':policy['roundId'],'candidateCommit':policy['candidateCommit'],'candidateDigest':policy['candidateDigest'],'status':'prepared-awaiting-human-evidence' if not reports else 'evidence-received-pending-gate-acceptance','submissionsReceived':len(reports),'acceptedByCoordinator':len(accepted),'preregistrationApproved':False,'gateAcceptanceComplete':False,'humanIdentityAuthenticatedBySoftware':False,'publicationAuthorized':False,'matrix':matrix,'submissions':reports,'pending':['Definir y aprobar humanamente tamaño, perfiles, tareas, tiempos, custodia y retiro antes de estudiar participantes.','Recibir originales y decisiones humanas vinculadas a sus huellas.','Resolver hallazgos, retests, desacuerdos y criterios de cada puerta; recibir una respuesta no completa el estudio.']}
    if coordination is not None:apply_gate_decisions(result,policy,coordination)
    return result


# Un registro de coordinación vale si corresponde a la ronda, lo firma una persona
# (actorType human, código C-…), tiene fecha y un comprobante con huella.
def human_record(folder,data,policy):
    if not isinstance(data,dict):raise ValueError('Registro de coordinación inválido.')
    if data.get('candidateDigest')!=policy['candidateDigest'] or data.get('roundId')!=policy['roundId']:raise ValueError('Coordinación de otra ronda o candidata.')
    if data.get('actorType')!='human' or not re.fullmatch('C-[A-Z0-9-]{3,30}',str(data.get('coordinatorCode',''))):raise ValueError('La aceptación necesita coordinación humana declarada.')
    timestamp(data.get('decidedAt'))
    proof=data.get('verificationRecord',{})
    if not isinstance(proof,dict) or not hash_ok(proof.get('sha256')):raise ValueError('Falta comprobante humano de coordinación.')
    verify_evidence(folder,[proof])


# Aplica plan.json: aprobación humana, perfiles, custodia, tiempo y cuotas por tarea
# (doble cribado exige dos personas). Solo cuentan respuestas iniciadas después del
# plan y que cumplen los criterios de aceptación declarados.
def apply_gate_decisions(result,policy,folder):
    plan=load(private_file(folder,'plan.json'));human_record(folder,plan,policy)
    if plan.get('approved') is not True:raise ValueError('Plan sin aprobación humana declarada.')
    if not text(plan.get('profiles'),20) or not text(plan.get('custodyAndWithdrawal'),30) or type(plan.get('timeBudgetMinutes')) is not int or plan['timeBudgetMinutes']<=0:raise ValueError('Plan sin perfiles, custodia, retiro o presupuesto de tiempo.')
    quotas=plan.get('sampleByTask',{})
    if not isinstance(quotas,dict) or not quotas or any(k not in TASKS or type(v) is not int or v<1 for k,v in quotas.items()):raise ValueError('Tamaño por tarea inválido; las tareas omitidas permanecen pendientes.')
    if 'doble-cribado' in quotas and quotas['doble-cribado']<2:raise ValueError('Doble cribado exige al menos dos personas distintas.')
    if any(timestamp(r['startedAt'])<timestamp(plan['decidedAt']) for r in result['submissions'] if r['task'] in quotas):raise ValueError('Plan posterior al comienzo de tareas; no se presenta como prerregistro.')
    criteria=plan.get('acceptanceCriteria',{})
    if not isinstance(criteria,dict) or any(not text(criteria.get(k),20) for k in quotas):raise ValueError('Faltan criterios de aceptación anteriores a las tareas.')
    result['preregistrationApproved']=True
    decisions=load(private_file(folder,'puertas.json'))
    if not isinstance(decisions,list) or len(decisions)!=len({d.get('task') for d in decisions}):raise ValueError('Decisiones de puerta duplicadas o mal formadas.')
    accepted={r['responseSha256']:r for r in result['submissions'] if r['acceptedByCoordinator']}
    for decision in decisions:
        human_record(folder,decision,policy);task=decision.get('task')
        if task not in quotas or decision.get('decision') not in {'accept','request-changes','reject'} or not text(decision.get('rationale'),30):raise ValueError('Puerta sin tarea planificada, decisión o razón.')
        row=result['matrix'][task];row['humanDecision']=decision['decision'];row['rationale']=decision['rationale']
        if decision['decision']!='accept':row['status']='changes-requested' if decision['decision']=='request-changes' else 'rejected-by-coordinator';continue
        hashes=decision.get('responseSha256s',[])
        if not isinstance(hashes,list) or len(set(hashes))!=len(hashes) or len(hashes)<quotas[task] or any(h not in accepted or accepted[h]['task']!=task for h in hashes):raise ValueError('Puerta sin suficientes originales aceptados de esta tarea.')
        records=[accepted[h] for h in hashes]
        if len({r['participantCode'] for r in records})<quotas[task]:raise ValueError('No hay participantes distintos suficientes.')
        if task in {'doble-cribado','transferencia-c2','replica-externa'} and any(r['independentWorkDeclared'] is not True for r in records):raise ValueError('Esta tarea requiere independencia declarada y comprobada por coordinación.')
        if task=='transferencia-c2' and any(r['assisted'] for r in records) and plan.get('assistancePolicy',{}).get(task)!='assisted-labelled':raise ValueError('Una transferencia asistida no se acepta como transferencia sin asistencia.')
        if any(timestamp(decision['decidedAt'])<timestamp(r['finishedAt']) for r in records):raise ValueError('Aceptación anterior a las tareas.')
        resolutions=decision.get('resolutions',[])
        for record in records:
            for finding in record.get('findings',[]):
                if finding['severity'] not in {'critical','major'}:continue
                match=[x for x in resolutions if x.get('responseSha256')==record['responseSha256'] and x.get('findingIndex')==finding['index']]
                if len(match)!=1 or match[0].get('disposition') not in {'not-reproduced','out-of-scope','accepted-risk'} or not text(match[0].get('rationale'),30):raise ValueError('Hallazgo bloqueante sin resolución razonada.')
                if finding['severity']=='critical' and match[0]['disposition']=='accepted-risk':raise ValueError('Un riesgo crítico no se acepta mediante esta puerta documental.')
                verify_evidence(folder,[match[0].get('evidence',{})])
        # El juicio sobre comprensión, independencia, métricas y desacuerdos
        # queda en un acta original, no se infiere de un checkbox.
        checks=decision.get('criteriaEvaluated',[])
        if not isinstance(checks,list) or criteria[task] not in checks:raise ValueError('La decisión no evalúa el criterio prerregistrado.')
        if task=='doble-cribado':
            references={d['referenceId'] for r in records for d in r.get('screeningDecisions',[])}
            if not references:raise ValueError('No hay referencias cribadas.')
            adjudications=decision.get('adjudications',[])
            for reference in references:
                opinions=[d['decision'] for r in records for d in r.get('screeningDecisions',[]) if d['referenceId']==reference]
                if len(opinions)!=len(records):raise ValueError('Los cribados no cubren las mismas referencias.')
                if len(set(opinions))>1 or 'uncertain' in opinions:
                    matches=[a for a in adjudications if a.get('referenceId')==reference]
                    if len(matches)!=1 or matches[0].get('decision') not in {'include','exclude'} or not text(matches[0].get('rationale'),30):raise ValueError('Desacuerdo bibliográfico sin adjudicación razonada.')
                    verify_evidence(folder,[matches[0].get('evidence',{})])
        row['status']='accepted-by-human-coordination';row['responsesUsed']=hashes
    complete=all(result['matrix'][task]['status']=='accepted-by-human-coordination' for task in quotas)
    result['gateAcceptanceComplete']=complete
    result['acceptedScope']=sorted(quotas)
    if complete:
        result['status']='scope-accepted-by-human-coordination-not-publication'
        result['pending']=['La aceptación se limita a las tareas del plan y al mismo paquete.','Las tareas no planificadas siguen pendientes.','La publicación y el tratamiento de datos personales requieren sus autorizaciones separadas.']


# Dos órdenes: `recibir` (un envío) y `estado` (todo el buzón). Un buzón ausente es un
# error: no se interpreta como cero respuestas.
def main():
    parser=argparse.ArgumentParser(description=__doc__);sub=parser.add_subparsers(dest='command',required=True)
    receive=sub.add_parser('recibir');receive.add_argument('--submission',type=Path,required=True);receive.add_argument('--output',type=Path,required=True)
    state=sub.add_parser('estado');state.add_argument('--inbox',type=Path,required=True);state.add_argument('--output',type=Path,required=True);state.add_argument('--coordination',type=Path)
    args=parser.parse_args();policy=load(ROOT/'editorial/ep11/protocolo.json')
    try:
        if args.command=='recibir':report=evaluate(args.submission,policy)
        else:
            if not args.inbox.is_dir():raise ValueError('Buzón ausente; no se deduce que haya cero respuestas.')
            folders=sorted(args.inbox.iterdir());reports=[]
            for folder in folders:
                if folder.is_symlink() or not folder.is_dir():raise ValueError('El buzón solo admite carpetas de envío sin enlaces.')
                reports.append(evaluate(folder,policy))
            report=summarize(reports,policy,args.coordination)
        args.output.parent.mkdir(parents=True,exist_ok=True)
        with args.output.open('x') as target:target.write(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
        print(json.dumps({'status':report['status'],'output':str(args.output)},ensure_ascii=False))
        if report['status'].startswith('invalid'):raise SystemExit(1)
    except (ValueError,KeyError,OSError,TypeError,json.JSONDecodeError) as error:parser.exit(1,'EP11: '+str(error)+'\n')

if __name__=='__main__':main()
