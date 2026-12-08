// Decisiones pedagógicas. No añade requisitos a Core 1.0.
// Una fila por patrón (en orden, del 1 al 30): [alternativa más sencilla, criterio para
// elegirla, límite de lo que demuestra el ejemplo]. El libro y las fichas la muestran
// junto a cada patrón para que nadie lo adopte sin comparar.
export const decisiones = [
  ['Una entidad sencilla sin derivados', 'Validar una sola colección antes de añadir repositorios.', 'El objeto congelado no demuestra autoridad distribuida.'],
  ['Una fecha de registro sin reconstrucción histórica', 'Guardar un único tiempo cuando la pregunta no requiere dos.', 'El orden temporal del ejemplo no demuestra relojes sincronizados.'],
  ['Colecciones separadas con autorización explícita', 'Elegir la partición tras verificar todas las rutas de acceso.', 'Comparar ámbitos no autentica al solicitante.'],
  ['Enumeración fija sin cambios de significado', 'Usarla si no se necesita interpretar ediciones anteriores.', 'Resolver una edición no prueba su conservación histórica.'],
  ['Consulta directa con índice nativo', 'Preferirla mientras cumpla latencia y frescura medidas.', 'El conteo local no demuestra actualización automática.'],
  ['Selección de campos en el motor', 'Usarla si cubre la consulta sin mantener otra copia.', 'Cubrir campos no sustituye autorización de campos sensibles.'],
  ['Actualización incremental', 'Elegirla si existe un historial completo y verificable.', 'Sumar fuentes no verifica un corte consistente ni equivalencia general.'],
  ['Reconstrucción total', 'Preferirla si faltan cambios o el cursor no es confiable.', 'Un cursor numérico no demuestra entrega completa ni tolerancia a fallos.'],
  ['Lectura directa de la fuente', 'Mantenerla si no hace falta publicar versiones derivadas.', 'Cambiar un valor en memoria no demuestra publicación atómica del motor.'],
  ['Restricción única o registro de operaciones', 'Comparar sus garantías ante duplicados y conflictos.', 'El mapa local no garantiza exactamente un efecto concurrente.'],
  ['Transacción o escritura condicional nativa', 'Usarla para comparar y actualizar en una operación indivisible.', 'La comparación local no demuestra exclusión bajo concurrencia.'],
  ['Transacción nativa con bandeja de salida', 'Comprobar que documento y evento se confirman juntos.', 'La bandera mismaTransaccion es una precondición simulada, no una transacción.'],
  ['Reconstrucción total de la copia', 'Preferirla si no se puede localizar la divergencia con certeza.', 'Comparar identificadores no demuestra igualdad del contenido.'],
  ['Exportación puntual documentada', 'Suficiente cuando no se promete repetición exacta.', 'Ordenar referencias no congela sus contenidos ni calcula huellas.'],
  ['Variable cruda sin transformación', 'Preferirla si no existe una fórmula que mantener.', 'Una fórmula de ejemplo no valida un modelo predictivo.'],
  ['Búsqueda documental sin generación', 'Preferirla cuando bastan documentos autorizados.', 'Filtrar un corpus recibido no demuestra autorización previa de la recuperación.'],
  ['Flujo manual autorizado', 'Preferirlo si no se justifica introducir un agente.', 'La aprobación booleana no autentica a la persona aprobadora.'],
  ['Caso de uso único con comandos explícitos', 'Suficiente si conserva autoridad y rechaza escrituras derivadas.', 'La función no aplica permisos del motor.'],
  ['Medición del índice nativo', 'Compararla con consulta directa y proyección equivalente.', 'Los números son entradas sintéticas, no resultados experimentales.'],
  ['Mantener temporalmente la proyección', 'Hacerlo si queda un consumidor o no hay reversión segura.', 'El contador recibido no descubre consumidores reales.'],
  ['Identificador asignado por el motor', 'Usarlo si permanece estable al mover y renombrar.', 'Un ejemplo de cambio de ubicación no prueba unicidad global.'],
  ['Validador de esquema en frontera', 'Elegirlo si expresa todas las reglas necesarias.', 'Validar coordenadas no verifica que la observación sea verdadera.'],
  ['Cambio aditivo compatible', 'Preferirlo si conserva significado y lectores existentes.', 'La conversión local no demuestra migración de toda una colección.'],
  ['Instantánea o sesión consistente del motor', 'Preferirla si proporciona el corte que la lectura necesita.', 'Igualar etiquetas de revisión no prueba una instantánea compartida.'],
  ['Lectura canónica actual', 'Preferirla cuando el atraso permitido es cero.', 'La edad depende de relojes y tiempos de origen confiables.'],
  ['Registro de exportación simple', 'Suficiente si no se promete reconstrucción verificable.', 'Validar formato de huella no comprueba el contenido al que apunta.'],
  ['Separación por entidad y tiempo', 'Aplicarla según la dependencia real de las observaciones.', 'La prueba local detecta entidad compartida, no toda fuga temporal o semántica.'],
  ['Respuesta manual o lista de evidencia', 'Preferirla si el umbral no puede calibrarse.', 'Una confianza recibida no demuestra calibración ni exactitud.'],
  ['No crear el derivado', 'Preferirlo mientras el beneficio no justifique su costo total.', 'El presupuesto usa entradas ilustrativas, no facturación observada.'],
  ['Registro técnico estructurado', 'Suficiente cuando no se necesita una narración derivada.', 'Ordenar eventos no demuestra integridad criptográfica ni ausencia de omisiones.']
].map(([alternativa, criterio, limite], index) => ({ id: index + 1, alternativa, criterio, limite }));
