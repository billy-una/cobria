// Equivalente JS de editorial/pc9/check.py: detecta identificadores del sistema retirado por huella.
import crypto from 'node:crypto';
import fs from 'node:fs';
const wanted = new Set(JSON.parse(fs.readFileSync(new URL('./huellas.json', import.meta.url), 'utf8')).sha256);
const sha = value => crypto.createHash('sha256').update(value).digest('hex');
// Parte el texto en palabras, prueba cada palabra, cada tramo de ruta y cada par de
// palabras seguidas, y compara su huella con la lista. Así se detecta el identificador
// sin tener que escribirlo en el repositorio.
export function hasRetiredIdentifier(text) {
  const words = (String(text).match(/[0-9a-záéíóúñü][0-9a-záéíóúñü._/-]*/gi) ?? []).map(w => w.toLowerCase().replace(/^[./_-]+|[./_-]+$/g, ''));
  return words.some((word, i) => [word, ...word.split('/'), i + 1 < words.length ? `${word} ${words[i + 1]}` : ''].some(c => c && wanted.has(sha(c))));
}
