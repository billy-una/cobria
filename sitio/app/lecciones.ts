/**
 * Lista lineal de lecciones para el cuaderno de lectura (LearningProgress).
 * Se calcula en el servidor y llega al navegador como propiedad: así el componente
 * de cliente no importa editorial/curriculum.json completo (unos 50 KB comprimidos
 * de JavaScript en cada ruta). Solo viajan id, título y enlace de cada lección.
 */
import curriculum from "../../editorial/curriculum.json";
import { lessonsOf } from "../../editorial/ep5/progress.mjs";

export type LeccionDelCurso = { id: string; title: string; href: string };

export const leccionesDelCurso: LeccionDelCurso[] = lessonsOf(curriculum).map(
  ({ id, title, href }: LeccionDelCurso) => ({ id, title, href }),
);
