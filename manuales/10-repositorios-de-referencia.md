# Repositorios de referencia y procedencia

Estos repositorios son fuentes empíricas y ejemplos de ingeniería usados para observar estructuras recurrentes. No implican que COBRIA haya inventado cada patrón ni que todo su código forme parte de la especificación.

| Repositorio | Acceso | Uso en COBRIA |
|---|---|---|
| COBRIA | [billy-una/cobria](https://github.com/billy-una/cobria) | Especificación, investigación, artículo, documento maestro, libro, implementación y resultados. |
| Eventos y multimedia | Privado, del autor | Datos deportivos fechados, servicios, catálogos, eventos, analítica y evolución arquitectónica. |
| Operación hotelera | Privado, del autor | Capas, operación hotelera, documentos, servicios, Daters, catálogos y responsabilidades. |
| Gobierno de nodos | Privado, del autor | Nodos `nX/snX/lX`, atributos compactos, Functions, capacidades, auditoría, seguridad y gobierno. |

Los sistemas observados se designan por su dominio y sin enlace: son repositorios privados y el
lector no puede abrirlos.

## Estado local observado

| Repositorio | Rama local | Commit observado |
|---|---|---|
| COBRIA | `main` | `0c2b747` |
| Eventos y multimedia | `codex/inventory-production-cutover-20260907` | `11625980` |
| Operación hotelera | `main` | `d57d388d` |
| Gobierno de nodos | `main` | `2a68195` |

Estos SHA describen el checkout local auditado, no garantizan por sí solos la última
versión del remoto. Antes de publicar evidencia se debe ejecutar `git fetch`, registrar
el SHA completo y comprobar licencia y ruta exacta.

El sitio interactivo se mantiene localmente en `COBRIA-atlas` y actualmente utiliza un
remoto privado de publicación de Sites. No se presenta como repositorio público GitHub.

## Registro mínimo de una observación

Un tercer sistema, de terceros, también se observó y se retiró del estudio por PC-9 el 1 de
diciembre de 2026; su auditoría y sus huellas ya no forman parte del repositorio. Los SHA de
la tabla anterior son
observaciones históricas y no representan automáticamente el estado actual.

```yaml
repository: <url-del-repositorio>
commit: <sha-verificado>
path: docs/architecture/arquitectura-nosql-v11.md
observedElement: ownership de nodos por módulo
classification: evidencia estructural
adaptation: regla neutral propuesta para COBRIA
limitations: un proyecto no demuestra validez universal
```

## Separación editorial

- **Especificación:** contratos neutrales sin nombres de proyectos.
- **Artículo:** perfiles anonimizados y método de observación.
- **Documento maestro:** trazabilidad metodológica detallada.
- **Libro:** ejemplos pedagógicos neutrales inspirados en problemas recurrentes.
- **Sitio:** enlaces públicos sin datos sensibles ni credenciales.

## Versiones reproducibles

Antes de una publicación formal se debe congelar un commit de cada repositorio utilizado. Una URL a `main` facilita navegar, pero no conserva el estado observado. El manifiesto de réplica debe registrar SHA, fecha, archivos incluidos y licencia comprobada.
