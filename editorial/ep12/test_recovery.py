# Pruebas de recovery.select_recovery: historiales incompletos, estados pendientes o
# identidades incoherentes se rechazan; gana la última publicación exitosa por fecha.
import copy
import json
import unittest
from pathlib import Path
from recovery import select_recovery


class RecoveryTests(unittest.TestCase):
    def setUp(self):
        self.data = json.loads((Path(__file__).parent / 'evidencia/10a1601/RECUPERACION-LECTURA.json').read_text())
        self.commit = self.data['deployments'][0]['sourceCommit']

    def test_observed_history_is_not_restore_proof(self):
        result = select_recovery(self.data, self.commit)
        self.assertEqual(result['versionNumber'], 18)
        for field in ('restoreTested', 'publicationAuthorized', 'archiveDownloadedAndVerified', 'providerExplicitActiveVersion'):
            self.assertIs(result[field], False)

    def test_rejects_incomplete_and_duplicate_history(self):
        for transform in (lambda d: d.update(completeHistory=False),
                          lambda d: d['deployments'].pop(),
                          lambda d: d['deployments'].append(copy.deepcopy(d['deployments'][0]))):
            data = copy.deepcopy(self.data)
            transform(data)
            with self.assertRaises(ValueError):
                select_recovery(data, self.commit)

    def test_rejects_identity_and_unknown_states(self):
        for field, value in [('reportedProjectId', 'other'), ('reportedVersionId', 'other'),
                             ('reportedDeploymentId', 'other'), ('status', 'running'),
                             ('querySucceeded', False), ('archiveHash', 'bad'),
                             ('archiveBytes', 0), ('url', 'https://other.example')]:
            data = copy.deepcopy(self.data)
            data['deployments'][0][field] = value
            with self.subTest(field=field), self.assertRaises(ValueError):
                select_recovery(data, self.commit)

    def test_rejects_wrong_fetched_source(self):
        with self.assertRaises(ValueError):
            select_recovery(self.data, '0' * 40)

    def test_failed_latest_version_is_never_selected(self):
        self.data['deployments'][0]['status'] = 'failed'
        row = self.data['deployments'][2]
        self.assertEqual(select_recovery(self.data, row['sourceCommit'])['versionNumber'], 16)

    def test_completion_time_not_version_number(self):
        row = self.data['deployments'][2]
        row['updatedAt'] = '2026-11-02T12:00:00+00:00'
        self.assertEqual(select_recovery(self.data, row['sourceCommit'])['versionNumber'], 16)
