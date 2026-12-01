"""Regresiones de aceptación y rechazo del cierre local; no simulan revisores."""
import copy
import json
from pathlib import Path
import tempfile
import unittest
import zipfile
from local_closure import assess_receipt,safe_path,verify_archive,digest

BASE=Path(__file__).resolve().parent

class LocalClosure(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.policy=json.loads((BASE/'politica-local.json').read_text());evidence=BASE.parents[1]/cls.policy['evidenceRoot']
        cls.original=json.loads((evidence/'RECIBO.json').read_text())
        cls.details={key:json.loads((evidence/'raster'/f'{key}-comparacion.json').read_text()) for key in cls.policy['pdfPages']}
    def setUp(self):self.receipt=copy.deepcopy(self.original);self.rasters=copy.deepcopy(self.details);self.config=copy.deepcopy(self.policy)
    def errors(self):return assess_receipt(self.receipt,self.config,self.rasters)
    def test_accepts_local_evidence_without_remote_ci_success(self):
        self.assertFalse(self.receipt.get('ciPassed'));self.assertEqual(self.errors(),[])
    def test_rejects_only_one_clone(self):
        self.receipt['builds'].pop();self.assertTrue(self.errors())
    def test_rejects_duplicate_clone_index(self):
        self.receipt['builds'][1]['index']=1;self.assertTrue(self.errors())
    def test_rejects_another_commit(self):
        self.receipt['builds'][1]['commit']='0'*40;self.assertTrue(self.errors())
    def test_rejects_dirty_clone(self):
        self.receipt['builds'][0]['cleanBeforeInstall']=False;self.assertTrue(self.errors())
    def test_rejects_hidden_reference_repository(self):
        self.receipt['builds'][0]['referenceRepositoriesAvailable']=True;self.assertTrue(self.errors())
    def test_rejects_missing_product(self):
        self.receipt['pdfComparisons'].pop();self.assertTrue(self.errors())
    def test_rejects_changed_page_despite_positive_summary(self):
        self.rasters['libro']['rasterPageSha256'][1][20]='0'*64;self.assertTrue(self.errors())
    def test_rejects_incomplete_semantic_pages(self):
        self.rasters['articulo']['semantic'][0]['pageTextSha256'].pop();self.assertTrue(self.errors())
    def test_rejects_missing_dependency_audit(self):
        self.receipt['audits'].pop();self.assertTrue(self.errors())
    def test_rejects_failed_editorial_comparison(self):
        self.receipt['editorialComparisons'][0]['equivalent']=False;self.assertTrue(self.errors())
    def test_rejects_reintroduced_remote_requirement(self):
        self.config['remoteCiRequired']=True;self.assertTrue(self.errors())
    def test_rejects_package_with_changed_bytes(self):
        with tempfile.TemporaryDirectory() as directory:
            p=Path(directory)/'archivo.zip';p.write_bytes(b'contenido original');expected=digest(p.read_bytes());p.write_bytes(b'contenido modificado')
            with self.assertRaisesRegex(ValueError,'huella'):verify_archive(p,expected,'1'*40,'2'*40)
    def test_rejects_zip_path_traversal(self):
        with tempfile.TemporaryDirectory() as directory:
            p=Path(directory)/'archivo.zip'
            with zipfile.ZipFile(p,'w') as z:z.writestr('../fuera.txt','ejemplo')
            with self.assertRaisesRegex(ValueError,'insegura'):verify_archive(p,digest(p.read_bytes()),'1'*40,'2'*40)
    def test_path_policy(self):
        self.assertTrue(safe_path('raster/libro-comparacion.json'))
        for name in ['../x','/absoluta','a/../x','a\\x','a//x']:self.assertFalse(safe_path(name))

if __name__=='__main__':unittest.main()
