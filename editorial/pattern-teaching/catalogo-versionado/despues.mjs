// DESPUÉS: cada edición del catálogo tiene versión; quien traduce un código dice qué versión usó.
const catalogos = {
  '2019.1': { 'AV-03': 'ave migratoria' },
  '2024.2': { 'AV-03': 'ave residente' },
};

export function describir(clave, version) {
  const catalogo = catalogos[version];
  if (!catalogo) throw new Error('CATALOG_VERSION_UNKNOWN');
  if (!(clave in catalogo)) throw new Error('CATALOG_VALUE_UNKNOWN');   // no se adivina
  return Object.freeze({ clave, significado: catalogo[clave], version });
}
