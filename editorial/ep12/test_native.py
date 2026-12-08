# Pruebas de native.py con datos ficticios: exportación autónoma y rechazo de archivos
# .tar con rutas, tamaños o huellas que no coinciden con el plan.
import io
import json
import subprocess
import tarfile
import tempfile
import unittest
from pathlib import Path
from native import verify_archive
from publication import sha


class NativeTests(unittest.TestCase):
    def setUp(self):
        self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup)
        self.root=Path(self.tmp.name);self.archive=self.root/'native.tar.gz'
        self.contents={'server/index.js':b'worker','client/downloads/libro.pdf':b'%PDF-test'}
        self.plan={'assetInventory':[{'path':k,'bytes':len(v),'sha256':sha(v)} for k,v in self.contents.items()], 'payloadDigest':'fixture','candidateCommit':'fixture','documentPackageSha256':'fixture'}

    def pack(self,contents,duplicate=False,symlink=False):
        with tarfile.open(self.archive,'w:gz') as tar:
            for name,data in contents.items():
                member=tarfile.TarInfo('dist/'+name);member.size=len(data);tar.addfile(member,io.BytesIO(data))
                if duplicate:tar.addfile(member,io.BytesIO(data))
            if symlink:
                member=tarfile.TarInfo('dist/link');member.type=tarfile.SYMTYPE;member.linkname='/etc/passwd';tar.addfile(member)

    def test_complete_archive_is_verified_without_extracting(self):
        self.pack(self.contents)
        self.assertEqual(verify_archive(self.archive,self.plan)['filesVerified'],2)

    def test_rejects_missing_extra_corrupt_and_duplicate_files(self):
        for contents,duplicate in [({'server/index.js':b'worker'},False),
                                  ({**self.contents,'extra':b'x'},False),
                                  ({**self.contents,'server/index.js':b'broken'},False),
                                  (self.contents,True)]:
            self.pack(contents,duplicate)
            with self.assertRaises(ValueError):verify_archive(self.archive,self.plan)

    def test_rejects_unsafe_paths_and_links(self):
        for contents,link in [({'../escape':b'x'},False),(self.contents,True)]:
            self.pack(contents,symlink=link)
            with self.assertRaises(ValueError):verify_archive(self.archive,self.plan)

    def test_standalone_build_requires_no_parent_repository(self):
        source=self.root/'publication-bundle';source.mkdir()
        (source/'.openai').mkdir();(self.root/'.openai').mkdir()
        config=b'{"project_id":"fixture"}'
        for folder in (source,self.root):(folder/'.openai/hosting.json').write_bytes(config)
        (source/'sample.pdf').write_bytes(b'%PDF-fixture')
        rows=[{'path':'.openai/hosting.json','bytes':len(config),'sha256':sha(config)}, {'path':'sample.pdf','bytes':12,'sha256':sha(b'%PDF-fixture')}]
        (self.root/'PLAN-NATIVO.json').write_text(json.dumps({'assetInventory':rows}))
        (self.root/'build.mjs').write_bytes(Path(__file__).with_name('native-build.mjs').read_bytes())
        result=subprocess.run(['node','build.mjs'],cwd=self.root,capture_output=True)
        self.assertEqual(result.returncode,0,result.stderr)
        self.assertEqual((self.root/'dist/sample.pdf').read_bytes(),b'%PDF-fixture')
        (source/'sample.pdf').write_bytes(b'%PDF-damaged')
        result=subprocess.run(['node','build.mjs'],cwd=self.root,capture_output=True)
        self.assertNotEqual(result.returncode,0)
        # El rechazo no destruye la última copia válida.
        self.assertEqual((self.root/'dist/sample.pdf').read_bytes(),b'%PDF-fixture')
