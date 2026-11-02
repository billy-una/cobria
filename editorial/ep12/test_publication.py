"""Fixtures ficticios sin red ni autorización real de publicación."""
import copy
import json
from pathlib import Path
import tempfile
import unittest
from publication import IDS,ROUTES,HEADERS,REVIEW_TASKS,sha,canonical,audit,seal_payload,promotion_decision,validate_origin,verify_plan,verify_local_assets


def example():
    headers={h:'valor ficticio' for h in HEADERS};headers.update({'x-content-type-options':'nosniff','x-frame-options':'DENY','cache-control':'no-cache','content-type':'text/html'})
    bodies={};headings={}
    for route in ROUTES:
        title='COBRIA fixture '+route;bodies[route]=f'<html><h1>{title}</h1></html>'.encode();headings[route]=[title]
    items=[]
    for key in sorted(IDS):
        body=('%PDF-1.7 web ficticio '+key).encode();path='/downloads/'+key+'.pdf';bodies[path]=body
        items.append({'id':key,'href':path,'bytes':len(body),'sha256':sha(body)})
    manifest={'items':items,'status':'candidate-non-stable','release':'fixture-rc'};bodies['/downloads/manifest.json']=json.dumps(manifest).encode()
    readers={}
    for key in sorted(IDS):
        path='/lecturas/'+key+'.html';bodies[path]=f'<h1>COBRIA {key} fixture</h1>'.encode();readers[path]={'bytes':len(bodies[path]),'sha256':sha(bodies[path])}
    plan={'candidateCommit':'a'*40,'candidateTree':'e'*40,'documentPackageSha256':'b'*64,'projectIdDeclaredInSource':'proyecto-ficticio','status':'candidate-non-stable','preparedOn':'2026-11-02','payloadDigest':'c'*64,'routes':ROUTES,'htmlHeadings':headings,'readers':readers,'downloadManifest':manifest,'downloadManifestSha256':sha(bodies['/downloads/manifest.json']),'assetInventory':[{'path':'client/downloads/manifest.json','bytes':len(bodies['/downloads/manifest.json']),'sha256':sha(bodies['/downloads/manifest.json'])}],'redirects':{'/antiguo':'/core'}}
    def fetch(path,limit):
        h=copy.deepcopy(headers)
        if path in plan['redirects']:return {'status':308,'headers':dict(h,location=plan['redirects'][path]),'body':b''}
        if path not in bodies:return {'status':404,'headers':h,'body':b'COBRIA 404 fixture'}
        if path.endswith('.pdf'):h.update({'content-type':'application/pdf','cache-control':'public, max-age=0, must-revalidate'})
        if path.endswith('.json'):h.update({'content-type':'application/json','cache-control':'public, max-age=0, must-revalidate'})
        return {'status':200,'headers':h,'body':bodies[path]}
    return plan,fetch,bodies


class PublicationTests(unittest.TestCase):
    def setUp(self):
        self.plan,self.fetch,self.bodies=example()
        self.ep11={'candidateCommit':self.plan['candidateCommit'],'candidateDigest':self.plan['documentPackageSha256'],'gateAcceptanceComplete':False,'matrix':{k:{'status':'pending-human-evaluation'} for k in REVIEW_TASKS}}
        self.authorization={'authorized':True,'actorType':'human','approverCode':'C-FICTICIO','approvalReference':'Comprobante ficticio solo para pruebas','approvalEvidenceSha256':'d'*64,'approvedAt':'2026-11-02T12:00:00-06:00','scope':'educational-candidate','candidateCommit':self.plan['candidateCommit'],'documentPackageSha256':self.plan['documentPackageSha256'],'payloadDigest':self.plan['payloadDigest'],'projectId':'proyecto-ficticio','targetAudience':'public','pendingReviewsAcknowledged':sorted(REVIEW_TASKS),'independentProposalDisclosed':True,'nonStableDisclosed':True}
        self.provider={'projectId':'proyecto-ficticio','payloadDigest':self.plan['payloadDigest'],'siteSourceCommit':'f'*40,'hostingArchiveSha256':'1'*64,'audience':'public','previousActiveVersionId':'version-ficticia-anterior','rollbackEvidenceSha256':'2'*64}
    def run_audit(self,fetch=None):return audit(self.plan,fetch or self.fetch,'http://127.0.0.1:12345',True)
    def test_positive_fixture_is_not_publication(self):
        r=self.run_audit();self.assertTrue(r['passed']);self.assertFalse(r['matchingPublicContentObserved']);self.assertFalse(r['publicationPerformedByThisTool'])
    def test_changed_pdf_rejected(self):
        self.bodies['/downloads/libro.pdf']=b'%PDF-1.7 distinto';self.assertFalse(self.run_audit()['passed'])
    def test_wrong_content_type_rejected(self):
        def fetch(path,limit):
            r=self.fetch(path,limit)
            if path.endswith('.pdf'):r['headers']['content-type']='text/html'
            return r
        self.assertFalse(self.run_audit(fetch)['passed'])
    def test_missing_security_header_rejected(self):
        def fetch(path,limit):
            r=self.fetch(path,limit);r['headers'].pop('content-security-policy',None);return r
        self.assertFalse(self.run_audit(fetch)['passed'])
    def test_changed_heading_rejected(self):
        self.bodies['/datos']=b'<h1>COBRIA otra pagina</h1>';self.assertFalse(self.run_audit()['passed'])
    def test_fallback_200_for_unknown_route_rejected(self):
        def fetch(path,limit):
            r=self.fetch(path,limit)
            if path=='/index.html':r['status']=200
            return r
        self.assertFalse(self.run_audit(fetch)['passed'])
    def test_cross_origin_redirect_rejected(self):
        def fetch(path,limit):
            r=self.fetch(path,limit)
            if path=='/antiguo':r['headers']['location']='https://otro.example/core'
            return r
        self.assertFalse(self.run_audit(fetch)['passed'])
    def test_incomplete_contract_cannot_pass_vacuously(self):
        self.plan['routes']=[]
        with self.assertRaisesRegex(ValueError,'incompleto'):self.run_audit()
    def test_credentials_and_non_https_rejected(self):
        for url in ['https://usuario:clave@example.com','http://example.com','https://example.com/ruta','https://example.com?x=1']:
            with self.assertRaises(ValueError):validate_origin(url)
    def test_local_override_cannot_target_another_host(self):
        with self.assertRaises(ValueError):validate_origin('http://example.com',True)
        self.assertEqual(validate_origin('http://127.0.0.1:12345',True),'http://127.0.0.1:12345')
    def test_no_authorization_blocks(self):self.assertFalse(promotion_decision(self.plan,self.ep11,None,None)['readyForPublication'])
    def test_candidate_can_be_ready_only_under_explicit_fixture_limits(self):
        r=promotion_decision(self.plan,self.ep11,self.authorization,self.provider);self.assertTrue(r['readyForPublication']);self.assertFalse(r['published']);self.assertFalse(r['authorizationAuthenticityVerifiedBySoftware'])
    def test_stable_promotion_cannot_hide_missing_reviews(self):
        self.authorization['scope']='stable';self.assertFalse(promotion_decision(self.plan,self.ep11,self.authorization,self.provider)['readyForPublication'])
    def test_even_completed_reviews_cannot_relabel_rc_as_stable(self):
        self.ep11['gateAcceptanceComplete']=True
        for task in self.ep11['matrix']:self.ep11['matrix'][task]['status']='accepted-by-human-coordination'
        self.authorization['scope']='stable';self.assertFalse(promotion_decision(self.plan,self.ep11,self.authorization,self.provider)['readyForPublication'])
    def test_missing_pending_disclosure_blocks(self):
        self.authorization['pendingReviewsAcknowledged']=[];self.assertFalse(promotion_decision(self.plan,self.ep11,self.authorization,self.provider)['readyForPublication'])
    def test_other_candidate_authorization_blocks(self):
        self.authorization['payloadDigest']='0'*64;self.assertFalse(promotion_decision(self.plan,self.ep11,self.authorization,self.provider)['readyForPublication'])
    def test_old_review_state_blocks(self):
        self.ep11['candidateCommit']='0'*40;self.assertFalse(promotion_decision(self.plan,self.ep11,self.authorization,self.provider)['readyForPublication'])
    def test_without_rollback_blocks(self):
        self.provider.pop('previousActiveVersionId');self.assertFalse(promotion_decision(self.plan,self.ep11,self.authorization,self.provider)['readyForPublication'])
    def test_audience_change_blocks(self):
        self.provider['audience']='owner-private';self.assertFalse(promotion_decision(self.plan,self.ep11,self.authorization,self.provider)['readyForPublication'])
    def test_unfilled_approval_date_blocks_cleanly(self):
        self.authorization['approvedAt']=None;self.assertFalse(promotion_decision(self.plan,self.ep11,self.authorization,self.provider)['readyForPublication'])
    def test_plan_digest_rejects_modified_record(self):
        with tempfile.TemporaryDirectory() as folder:
            record=copy.deepcopy(self.plan);record['planDigest']=sha(canonical(record));p=Path(folder)/'PLAN.json';p.write_text(json.dumps(record));verify_plan(p)
            record['payloadDigest']='0'*64;p.write_text(json.dumps(record))
            with self.assertRaisesRegex(ValueError,'alterado'):verify_plan(p)


class SourceBindingTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.addCleanup(self.temp.cleanup);self.site=Path(self.temp.name)/'sitio'
        for folder in ['dist/client/downloads','dist/client/lecturas','dist/server','worker','.openai']:(self.site/folder).mkdir(parents=True)
        (self.site/'dist/server/index.js').write_text('// FICTICIO: no ejecutable de un sitio real.')
        (self.site/'dist/server/wrangler.json').write_text(json.dumps({'main':'index.js','assets':{'binding':'ASSETS','run_worker_first':True}}))
        (self.site/'worker/routing-policy.json').write_text(json.dumps({'redirects':{}}));(self.site/'.openai/hosting.json').write_text(json.dumps({'project_id':'proyecto-ficticio'}))
        self.original={'files':[]};self.receipt={'pdfComparisons':[]};self.items=[]
        for key in sorted(IDS):
            source=('%PDF-1.7 fuente ficticia '+key).encode();web=('%PDF-1.7 copia ficticia optimizada '+key).encode();name=key+'.pdf'
            self.original['files'].append({'path':'pdf/'+name,'bytes':len(source),'sha256':sha(source)})
            self.receipt['pdfComparisons'].append({'id':key,'sha256':[sha(source),'0'*64]})
            self.items.append({'id':key,'href':'/downloads/'+name,'source':'output/pdf/'+name,'sourceBytes':len(source),'sourceSha256':sha(source),'bytes':len(web),'sha256':sha(web)})
            (self.site/'dist/client/downloads'/name).write_bytes(web);(self.site/'dist/client/lecturas'/f'{key}.html').write_text('<h1>COBRIA fixture</h1>')
        self.write_manifest()
    def write_manifest(self):(self.site/'dist/client/downloads/manifest.json').write_text(json.dumps({'items':self.items,'status':'candidate-non-stable','release':'fixture-rc'}))
    def seal(self):return seal_payload(self.site,{'candidateCommit':'a'*40,'candidateTree':'b'*40,'packageSha256':'c'*64},self.receipt,self.original)
    def test_optimized_bytes_can_differ_when_source_binding_matches(self):self.assertEqual(len(self.seal()['downloadManifest']['items']),6)
    def test_other_editorial_source_rejected(self):
        self.items[0]['sourceSha256']='0'*64;self.write_manifest()
        with self.assertRaisesRegex(ValueError,'fuente editorial'):self.seal()
    def test_modified_local_web_pdf_rejected(self):
        (self.site/'dist/client/downloads'/Path(self.items[0]['href']).name).write_bytes(b'%PDF-1.7 modificado')
        with self.assertRaisesRegex(ValueError,'PDF web distinto'):self.seal()
    def test_missing_worker_binding_rejected(self):
        (self.site/'dist/server/wrangler.json').write_text('{}')
        with self.assertRaisesRegex(ValueError,'ASSETS'):self.seal()
    def test_changed_local_asset_after_sealing_rejected(self):
        plan=self.seal();verify_local_assets(self.site,plan);(self.site/'dist/server/index.js').write_text('// otro contenido')
        with self.assertRaisesRegex(ValueError,'cambió'):verify_local_assets(self.site,plan)
    def test_uninventoried_asset_rejected(self):
        plan=self.seal();(self.site/'dist/client/extra.txt').write_text('archivo añadido')
        with self.assertRaisesRegex(ValueError,'cambió'):verify_local_assets(self.site,plan)

if __name__=='__main__':unittest.main()
