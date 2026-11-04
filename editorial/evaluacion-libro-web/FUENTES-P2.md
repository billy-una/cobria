# Fuentes fijadas para reproducir ELW21-P2

**Fecha:** 4 de noviembre de 2026. **Estado:** ELW21-P2 sigue siendo un borrador sin aprobar.
Sin participantes, consentimientos ni sesiones. Fijar estas fuentes no aprueba el estudio, el
protocolo ni el consentimiento, y no autoriza distribuir el paquete.

- **Commit base:** `3968ad0890bcd9d44e4273bd7317c9f41282e6c9`.
- **Commit de estas fuentes:** el que introduce este archivo (`git log -- editorial/evaluacion-libro-web/FUENTES-P2.md`).
  Un archivo no puede contener la huella del commit que lo crea.
- **Código y licencias de los ZIP:** se leen del commit `10a16014bc4972a560f3ff54479fb74d992975ea`.

## Archivos fijados

Rutas relativas a `editorial/evaluacion-libro-web/`. Función «Generar»: los lee el generador. «Verificar»: comprueban el
resultado y la coherencia de los registros.

| Archivo | Función | SHA-256 |
|---|---|---|
| `LEEME.md` | Generar | `3d549a3aeaa35c93be3da782b567644f7d1cfdea6fc85f52957f906c2c11934d` |
| `PROTOCOLO.md` | Generar | `9e985db58c90b281cbf04d5513ecd9772806e8359b8e679cc04080c796d4f167` |
| `GUIA-COORDINACION.md` | Generar | `d21f95ee6f460680f4555da8bd3024217befa2bded08d8e2be512564d85f9862` |
| `CONSENTIMIENTO-PROPUESTO.md` | Generar | `93973671d2843c12af857c4b2a646d542bf1f521fff02dbe6c50f462891e85aa` |
| `REGISTRO-SESION.md` | Generar | `2b0d7a4b83fed6aa27875bf5508011165b2b60d7154f51532680b38e5939bea1` |
| `TARJETAS-PARTICIPANTES.md` | Generar | `67910ceff9e254abd4a44077a785ff12149e9fc41b529b067462592840076c49` |
| `TARJETAS-ACCESIBILIDAD.md` | Generar | `1b7acb04a80e4ed36854aebcec6d86f1eada48e19702191f963053d8d1fec69b` |
| `aprobacion-plan-plantilla.json` | Generar | `d013e0adc99c783d13ee1084bc4f1d5fa9eb855bd80f20cd4171350fe563801a` |
| `identidad.json` | Generar | `860f514eb174f33cc0da9f1c4dcd667cbe8c7d81fbfbcbde6697a03a0e97190e` |
| `paquete.json` | Generar | `f08c736673e3fbbb36b223eaffa964e51486e388dd323ad42a6dda37f7bd3c7b` |
| `preparar.py` | Generar | `a7ce63c0d0a21a29dca0ac9f3ccac58757d6b27741aa516c8aeabb29aee6464b` |
| `verificar_paquete.py` | Verificar | `cc8f19ceeae893e7829ed0adbec27a7d67bf65c3958b60b54a58bfe1cad0db67` |
| `test_paquete.py` | Verificar | `abf2cfa3be4b96e735f707b3d1ed5baa42c9674ca82e37adedabe3ced9d4e50c` |
| `historico/ELW21-P1/LEEME.md` | Verificar | `c7643f6ed2a946d7b8005784fe9a912fb4d3ba4ee32a07e614f8b0ae9dff8d29` |
| `historico/ELW21-P1/identidad.json` | Verificar | `d55a0237c135a2d4a4fc891bef4c6cb73602af66ef6ebd8d98aa296ec55cd6a4` |
| `historico/ELW21-P1/paquete.json` | Verificar | `5c8d685b55764cf14c7cea57e23b100a8bae599fa221e78039f37ef2f6470788` |

## Insumo externo: el libro

El libro **no está en Git** y este commit no lo agrega; se identifica por huella.

- **Identidad:** `book` en `identidad.json`, 16 574 147 bytes, SHA-256
  `0eab7b59b456bad78bc34af0e4632b2d1168143a0bef15f878e504ba34db0d5a`.
- **Procedencia:** copia web publicada del libro, en `/downloads/COBRIA-libro-web.pdf` y en los
  ZIP P1 y P2. Autor Billy Jak Cordero Porras; el PDF declara CC BY 4.0 para textos e ilustraciones.
- **Por qué no se incluye:** no hace falta para identificarlo y los PDF derivados quedan fuera
  de Git. Esto no decide si podría versionarse. Las declaraciones de `PROVENANCE.md` no son
  una opinión legal.
- **Atención:** `sitio/public/downloads/COBRIA-libro-web.pdf` local tiene otra huella. No usarla.

Por eso la reproducción desde el commit necesita además ese archivo externo.

## ZIP esperados

| ZIP | Bytes | SHA-256 |
|---|---|---|
| `COBRIA-evaluacion-participantes-ELW21-P2.zip` | 13 636 924 | `ca2effcb1f054a136c101ff779ce221e7d49c5b56b4dfb8f9db1935c45d50659` |
| `COBRIA-evaluacion-coordinacion-ELW21-P2.zip` | 16 566 | `8d4f71dde911fb25555f583a9cc23d5db9213608711dcf70f598804289d2c50b` |

Los ZIP siguen en una carpeta ignorada y no se versionan.

## Reproducción

Sustituir `COMMIT` y las rutas. Las herramientas solo necesitan Git y Python estándar.

```sh
git clone --no-hardlinks <repositorio> <temporal>/clon
git -C <temporal>/clon checkout --detach COMMIT
unzip -p <ZIP-participantes-P1-o-P2> libro/COBRIA-libro-web.pdf > <temporal>/COBRIA-libro-web.pdf
cd <temporal>/clon
python3 editorial/evaluacion-libro-web/preparar.py --book <temporal>/COBRIA-libro-web.pdf --output <temporal>/gen1 --require-clean
python3 editorial/evaluacion-libro-web/preparar.py --book <temporal>/COBRIA-libro-web.pdf --output <temporal>/gen2 --require-clean
python3 editorial/evaluacion-libro-web/verificar_paquete.py --folder <temporal>/gen1 --record <temporal>/gen1/RECIBO.json
shasum -a 256 <temporal>/gen1/*.zip
```

Comparar por separado: los ZIP con las huellas anteriores; `MANIFIESTO.json` y miembros; y
`RECIBO.json`. Este último es externo a los ZIP y **se espera distinto** del original, porque
añade `sourceCommit` y `sourceTreeClean`. Igualdad de ZIP no significa igualdad de toda la carpeta.

## Límites

- `preparar.py` es posterior a la generación original de P2, y no se conservó la versión usada.
- Los resultados de cada ejecución se guardan en la carpeta local ignorada, no en este archivo.
- Reproducir en la misma computadora no es una réplica externa.
- Otras fuentes de trabajo de esta etapa siguen sin confirmar y quedan fuera de este commit.
