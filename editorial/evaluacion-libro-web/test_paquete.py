import json
from pathlib import Path
import tempfile
import unittest
import zipfile
from preparar import DOCS_COORDINATOR,DOCS_PARTICIPANT,archive,check_sealed,fixed_time,prepare,sha,HERE
from verificar_paquete import verify_folder


FIXTURE={'supplementId':'fixture','preparedOn':'2026-01-02'}


def packet_folder(root,files=None):
    files=files or {'notas.md':b'Original de prueba'}
    folder=Path(root)/'paquete';folder.mkdir()
    packet=archive(folder/'p.zip',files,FIXTURE)
    record={'supplementId':'fixture','planApproved':False,'participantsRecruited':0,'sessionsPerformed':0,'packets':[packet]}
    (folder/'RECIBO.json').write_text(json.dumps(record))
    return folder,record


class EvaluationPacketTests(unittest.TestCase):
    def test_manifest_seals_original_bytes(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/'packet.zip';files={'notas.md':b'Original de prueba','ejemplo/a.mjs':b'console.log(3);'}
            archive(p,files,FIXTURE)
            with zipfile.ZipFile(p) as z:
                m=json.loads(z.read('MANIFIESTO.json'))
                self.assertEqual(set(z.namelist()),set(files)|{'MANIFIESTO.json'})
                for row in m['files']:self.assertEqual(sha(z.read(row['path'])),row['sha256'])
            with self.assertRaises(FileExistsError):archive(p,files,FIXTURE)

    def test_wrong_book_fails_before_creating_output(self):
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/'false.pdf';p.write_bytes(b'%PDF-not-the-approved-book');target=Path(tmp)/'out'
            with self.assertRaises(ValueError):prepare(p,target)
            self.assertFalse(target.exists())

    def test_unsafe_entry_is_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            with self.assertRaises(ValueError):archive(Path(tmp)/'bad.zip',{'../outside':b'x'},FIXTURE)

    def test_preparation_never_records_human_approval(self):
        identity=json.loads((HERE/'identidad.json').read_text());approval=json.loads((HERE/'aprobacion-plan-plantilla.json').read_text())
        self.assertFalse(identity['planApproved']);self.assertFalse(approval['approved'])
        self.assertEqual(identity['sessionsPerformed'],0);self.assertEqual(identity['participantsRecruited'],0)
        self.assertIsNone(approval['responsable'])

    def test_entry_time_comes_from_identity_not_from_the_code(self):
        self.assertEqual(fixed_time(FIXTURE),(2026,1,2,0,0,0))
        with tempfile.TemporaryDirectory() as tmp:
            p=Path(tmp)/'a.zip';archive(p,{'x.md':b'x'},FIXTURE)
            with zipfile.ZipFile(p) as z:self.assertEqual({i.date_time for i in z.infolist()},{(2026,1,2,0,0,0)})

    def test_sealed_identity_rejects_different_bytes(self):
        identity={'supplementId':'S1'};packets=[{'path':'a.zip','sha256':'distinta'}]
        record={'supplementId':'S1','packets':[{'path':'a.zip','sha256':'sellada'}]}
        with self.assertRaises(ValueError):check_sealed(identity,packets,record)
        check_sealed(identity,record['packets'],record)
        check_sealed({'supplementId':'S2'},packets,record)

    def test_current_record_matches_current_identity(self):
        identity=json.loads((HERE/'identidad.json').read_text());record=json.loads((HERE/'paquete.json').read_text())
        self.assertIn(record['supplementId'],(identity['supplementId'],identity['supersedes']));self.assertFalse(record['planApproved'])

    def test_verifier_accepts_intact_packet(self):
        with tempfile.TemporaryDirectory() as tmp:
            folder,record=packet_folder(tmp)
            self.assertEqual(verify_folder(folder,record),[])

    def test_verifier_detects_changed_zip_and_extra_entry(self):
        with tempfile.TemporaryDirectory() as tmp:
            folder,record=packet_folder(tmp)
            with zipfile.ZipFile(folder/'p.zip','a') as z:z.writestr('extra.md','no declarado')
            problems=verify_folder(folder,record)
            self.assertTrue(any('huella' in p for p in problems))
            self.assertTrue(any('no declarada' in p for p in problems))

    def test_verifier_detects_claimed_approval_or_receipt_mismatch(self):
        with tempfile.TemporaryDirectory() as tmp:
            folder,record=packet_folder(tmp)
            self.assertTrue(any('aprobación' in p for p in verify_folder(folder,{**record,'planApproved':True})))
            self.assertTrue(any('RECIBO' in p for p in verify_folder(folder,{**record,'sessionsPerformed':1})))

    def test_verifier_does_not_write(self):
        with tempfile.TemporaryDirectory() as tmp:
            folder,record=packet_folder(tmp)
            before={p.name:p.read_bytes() for p in folder.iterdir()}
            verify_folder(folder,record)
            self.assertEqual(before,{p.name:p.read_bytes() for p in folder.iterdir()})

    def test_private_record_stays_with_coordination(self):
        self.assertNotIn('REGISTRO-SESION.md',DOCS_PARTICIPANT)
        self.assertNotIn('GUIA-COORDINACION.md',DOCS_PARTICIPANT)
        self.assertIn('REGISTRO-SESION.md',DOCS_COORDINATOR)
        self.assertIn('TARJETAS-ACCESIBILIDAD.md',DOCS_PARTICIPANT)

    def test_sample_stays_proposal_and_adds_up(self):
        identity=json.loads((HERE/'identidad.json').read_text());sample=identity['proposedSample']
        self.assertEqual(sample['status'],'propuesta-pendiente-de-acta')
        self.assertEqual(sample['mainSessions'],sample['noPreviousIndependentProgram']+sample['initialExperience'])
        self.assertEqual(sample['mainSessions'],sample['sessionsBookFirst']+sample['sessionsWebFirst'])
        self.assertIn(f"**{sample['mainSessions']} personas adultas**",(HERE/'PROTOCOLO.md').read_text())

    def test_previous_supplement_is_preserved(self):
        identity=json.loads((HERE/'identidad.json').read_text())
        old=HERE/'historico'/identity['supersedes']
        self.assertEqual(json.loads((old/'identidad.json').read_text())['supplementId'],identity['supersedes'])
        self.assertEqual(json.loads((old/'paquete.json').read_text())['supplementId'],identity['supersedes'])
        self.assertEqual(json.loads((old/'identidad.json').read_text())['book'],identity['book'])

    def test_published_ownership_reference_is_portable_and_hashed(self):
        folder=HERE.parent/'ep12/evidencia/publicacion-20261102/autorizacion-21'
        provider=json.loads((folder/'alojamiento.json').read_text())
        name=provider['ownershipReadEvidence']
        names=[p.name for p in folder.iterdir() if p.is_file()]
        self.assertIn(name,names)
        self.assertEqual(len(names),len({n.casefold() for n in names}))
        self.assertEqual(sha((folder/name).read_bytes()),provider['ownershipReadEvidenceSha256'])
        self.assertEqual(json.loads((folder/name).read_text())['role'],'owner')
