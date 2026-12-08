# Pruebas de patch_delivery.prepare con datos ficticios: la candidata corregida se crea
# en carpeta nueva, sin tocar la fuente ni desplegar. Ejecutar con
# python3 -m unittest discover -s editorial/ep12 -p 'test_*.py'.
import json
import shutil
import tempfile
import unittest
from pathlib import Path
from patch_delivery import prepare
from publication import canonical,sha


class DeliveryTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup)
        self.root=Path(self.tmp.name);self.source=self.root/'source';self.source.mkdir()
        bundle=self.source/'publication-bundle'
        data={'server/index.js':b'export default {};','client/_redirects':b'/old /new 308','client/downloads/manifest.json':b'{"fixture":true}', 'client/downloads/a.pdf':b'%PDF-fixture','client/lecturas/a.html':b'<h1>Fixture</h1>'}
        for name,value in data.items():
            p=bundle/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(value)
        shutil.copytree(bundle,self.source/'dist')
        (self.source/'README.md').write_text('Fixture')
        inventory=[{'path':p.relative_to(bundle).as_posix(),'bytes':p.stat().st_size,'sha256':sha(p.read_bytes())} for p in sorted(bundle.rglob('*')) if p.is_file()]
        plan={'assetInventory':inventory,'payloadDigest':sha(canonical(inventory)),'downloadManifest':{'items':[{'href':'/downloads/a.pdf'}]},'readers':{'/lecturas/a.html':{}},'kind':'fixture'}
        plan['planDigest']=sha(canonical(plan));(self.source/'PLAN-NATIVO.json').write_text(json.dumps(plan))

    def test_preserves_document_bytes_and_removes_static_interception(self):
        result=prepare(self.source,self.root/'corrected')
        bundle=self.root/'corrected/publication-bundle'
        for route,alias in result['deliveryCorrection']['routes'].items():
            self.assertFalse((bundle/'client'/route.lstrip('/')).exists())
            self.assertEqual((bundle/'client'/alias['storagePath'].lstrip('/')).read_bytes(),(self.source/'publication-bundle/client'/route.lstrip('/')).read_bytes())
        self.assertFalse((bundle/'client/_redirects').exists())
        self.assertEqual((bundle/'server/application.js').read_bytes(),b'export default {};')
        self.assertTrue(result['deliveryCorrection']['requiresNewSavedVersion'])
        self.assertFalse(result['deliveryCorrection']['scientificDocumentsChanged'])

    def test_rejects_source_changed_after_build(self):
        (self.source/'publication-bundle/client/downloads/a.pdf').write_bytes(b'changed')
        with self.assertRaises(ValueError):prepare(self.source,self.root/'corrected')
        self.assertFalse((self.root/'corrected').exists())

    def test_refuses_to_overwrite_previous_candidate(self):
        target=self.root/'corrected';target.mkdir();(target/'keep').write_text('keep')
        with self.assertRaises(ValueError):prepare(self.source,target)
        self.assertEqual((target/'keep').read_text(),'keep')
