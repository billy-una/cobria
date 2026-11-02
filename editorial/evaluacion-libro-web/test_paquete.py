import json
from pathlib import Path
import tempfile
import unittest
import zipfile
from preparar import archive,prepare,sha,HERE


class EvaluationPacketTests(unittest.TestCase):
    def test_manifest_seals_original_bytes(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/'packet.zip';files={'notas.md':b'Original de prueba','ejemplo/a.mjs':b'console.log(3);'}
            archive(p,files,{'supplementId':'fixture'})
            with zipfile.ZipFile(p) as z:
                m=json.loads(z.read('MANIFIESTO.json'))
                self.assertEqual(set(z.namelist()),set(files)|{'MANIFIESTO.json'})
                for row in m['files']:self.assertEqual(sha(z.read(row['path'])),row['sha256'])
            with self.assertRaises(FileExistsError):archive(p,files,{'supplementId':'fixture'})

    def test_wrong_book_fails_before_creating_output(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/'false.pdf';p.write_bytes(b'%PDF-not-the-approved-book');target=Path(tmp)/'out'
            with self.assertRaises(ValueError):prepare(p,target)
            self.assertFalse(target.exists())

    def test_unsafe_entry_is_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            with self.assertRaises(ValueError):archive(Path(tmp)/'bad.zip',{'../outside':b'x'},{'supplementId':'fixture'})

    def test_preparation_never_records_human_approval(self):
        identity=json.loads((HERE/'identidad.json').read_text());approval=json.loads((HERE/'aprobacion-plan-plantilla.json').read_text())
        self.assertFalse(identity['planApproved']);self.assertFalse(approval['approved'])
        self.assertEqual(identity['sessionsPerformed'],0);self.assertEqual(identity['participantsRecruited'],0)
        self.assertIsNone(approval['responsable'])

    def test_published_ownership_reference_is_portable_and_hashed(self):
        folder=HERE.parent/'ep12/evidencia/publicacion-20261102/autorizacion-21'
        provider=json.loads((folder/'alojamiento.json').read_text())
        name=provider['ownershipReadEvidence']
        names=[p.name for p in folder.iterdir() if p.is_file()]
        self.assertIn(name,names)
        self.assertEqual(len(names),len({n.casefold() for n in names}))
        self.assertEqual(sha((folder/name).read_bytes()),provider['ownershipReadEvidenceSha256'])
        self.assertEqual(json.loads((folder/name).read_text())['role'],'owner')
