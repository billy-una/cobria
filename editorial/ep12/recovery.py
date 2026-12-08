"""Evalúa metadatos de recuperación; no restaura ni autoriza publicación."""
import argparse
import datetime
import json
import re
from pathlib import Path


# Con el historial completo de despliegues, elige la última publicación exitosa (por
# fecha de finalización) como candidata de recuperación, vinculada a su archivo y al
# commit consultado. No descarga, no restaura y no autoriza nada.
def select_recovery(evidence, fetched_commit):
    site = evidence['site']
    rows = evidence['deployments']
    if evidence.get('completeHistory') is not True or not rows:
        raise ValueError('Historial incompleto')
    numbers = [row['number'] for row in rows]
    if sorted(numbers) != list(range(1, site['latestSavedVersion'] + 1)):
        raise ValueError('Versiones ausentes o duplicadas')
    for row in rows:
        if (row.get('querySucceeded') is not True
                or row['reportedProjectId'] != site['id']
                or row['reportedVersionId'] != row['id']
                or not row['id'].startswith(site['id'] + '~')
                or row['reportedDeploymentId'] != row['deploymentId']):
            raise ValueError('Identidad o consulta inconsistente')
        if row['status'] not in ('succeeded', 'failed', 'cancelled'):
            raise ValueError('Despliegue pendiente o estado desconocido')
    successes = [r for r in rows if r['status'] == 'succeeded' and r['type'] == 'publish']
    if not successes:
        raise ValueError('No hay publicación exitosa')
    # La fecha de finalización cuenta; el número de versión no prueba activación.
    def timestamp(row):
        value = datetime.datetime.fromisoformat(row['updatedAt'].replace('Z', '+00:00'))
        if value.tzinfo is None:
            raise ValueError('Fecha sin zona horaria')
        return value
    chosen = max(successes, key=timestamp)
    if (not re.fullmatch(r'sha256:[0-9a-f]{64}', chosen.get('archiveHash', ''))
            or type(chosen.get('archiveBytes')) is not int or chosen['archiveBytes'] <= 0
            or not re.fullmatch(r'[0-9a-f]{40}', chosen.get('sourceCommit', ''))
            or chosen['sourceCommit'] != fetched_commit
            or chosen.get('url') != site['liveUrl']):
        raise ValueError('Archivo o fuente de recuperación no vinculados')
    return {
        'status': 'candidata-de-recuperacion-identificada-no-ensayada',
        'projectId': site['id'], 'versionId': chosen['id'],
        'versionNumber': chosen['number'], 'deploymentId': chosen['deploymentId'],
        'sourceCommit': fetched_commit, 'declaredArchiveSha256': chosen['archiveHash'],
        'declaredArchiveBytes': chosen['archiveBytes'],
        'providerExplicitActiveVersion': False, 'archiveDownloadedAndVerified': False,
        'restoreTested': False, 'publicationAuthorized': False,
    }


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--evidence', type=Path, required=True)
    parser.add_argument('--fetched-commit', required=True)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    result = select_recovery(json.loads(args.evidence.read_text()), args.fetched_commit)
    with args.output.open('x') as target:
        json.dump(result, target, ensure_ascii=False, indent=2)
        target.write('\n')
