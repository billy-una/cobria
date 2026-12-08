/**
 * Arma el currículo único que consumen el libro y el sitio.
 *
 * Entradas (todas en editorial/): pedagogy.json (módulos y lecciones base),
 * pedagogy-extension.json (lecciones extra y metadatos por módulo), labs.json
 * (30 laboratorios), engineering-practices.json (prácticas OP), data-lessons.json y
 * architecture-lessons.json (lecciones que se comprueban con una prueba real).
 * Salidas: curriculum.json (contenido completo) y content-map.json (mapa de rutas,
 * secciones del libro, laboratorios y prácticas por módulo).
 * Valida mientras arma: cualquier dato incompleto detiene el proceso con un mensaje
 * que dice qué falta, para no publicar un libro o un sitio con huecos.
 * Uso: `node editorial/build-curriculum.mjs` (lo llaman también libro y sitio).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { practiceFor } from './lesson-practice.mjs';
import { buildEp2 } from './ep2/build.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));

/** Construye, valida y escribe el currículo. Devuelve el objeto escrito. */
export function buildCurriculum() {
  // Primero regenera el taller desde cero (EP2), del que dependen algunas lecciones.
  buildEp2();
  const base = JSON.parse(fs.readFileSync(path.join(here, "pedagogy.json"), "utf8"));
  const extension = JSON.parse(fs.readFileSync(path.join(here, "pedagogy-extension.json"), "utf8"));
  const labs = JSON.parse(fs.readFileSync(path.join(here, "labs.json"), "utf8"));
  const engineering = JSON.parse(fs.readFileSync(path.join(here, "engineering-practices.json"), "utf8"));
  const dataLessons = JSON.parse(fs.readFileSync(path.join(here, "data-lessons.json"), "utf8"));
  const architectureLessons = JSON.parse(fs.readFileSync(path.join(here, "architecture-lessons.json"), "utf8"));
  // Talleres cuyas lecciones se comprueban con una prueba concreta de la aplicación de referencia.
  const workshops = [dataLessons, ...architectureLessons.modules.map(module=>({...module,
    guide:architectureLessons.guide,testFile:architectureLessons.testFile}))];
  const modules = base.modules.map((module, moduleIndex) => {
    // De «operaciones» se conservan solo las dos primeras lecciones base; el resto viene de la extensión.
    const original = module.key === "operaciones" ? module.lessons.slice(0, 2) : module.lessons;
    const extra = extension.extraLessons[module.key] ?? [];
    const meta = extension.moduleMeta[module.key];
    if (!meta) throw new Error(`Falta metadata del módulo ${module.key}`);
    const workshop = workshops.find(item=>item.module===module.key);
    // Si el módulo tiene taller, cada lección lleva su comando: ejecuta solo la prueba
    // con ese nombre exacto (--test-name-pattern) y en formato TAP.
    const sourceLessons = workshop ? workshop.lessons.map(lesson => {
      const testFile = workshop.testFile ?? 'replication/examples/ecosistema-app/test/datos-c2.test.mjs';
      const pattern = `--test-name-pattern=^${lesson.testName}$`;
      return {...lesson, guide:workshop.guide, codeKind:'lectura-guiada', execution:{
        cwd:'.', binary:'node', argv:['--test','--test-reporter=tap',pattern,testFile],
        command:`node --test --test-reporter=tap --test-name-pattern='^${lesson.testName}$' ${testFile}`,
        kind:'prueba-local', minimumPassed:1, expected:lesson.expected,
        prerequisites:['Node.js 22.13 o superior.', 'Terminal en la raíz de COBRIA; no requiere instalar paquetes ni conectar un motor.'],
        tests:[testFile], troubleshooting:['pass 0 no demuestra el caso: revisa el nombre exacto de la prueba.',
          workshop.module === 'datos' ? 'Si hay fail, lee el primer error y compáralo con el diccionario; no cambies la regla para obtener verde.' :
            'Si hay fail, lee el primer error y compáralo con el contrato y el mapa de responsabilidades; no ocultes el rechazo.']
      }};
    }) : [...original, ...extra];
    // La guía del taller y su fuente de datos pasan a ser las primeras fuentes del módulo.
    if (module.key === dataLessons.module) meta.sources = [dataLessons.guide,
      'replication/examples/ecosistema-app/data/diccionario-observaciones.json', ...meta.sources];
    else if(workshop) meta.sources = [workshop.guide,
      'replication/examples/ecosistema-app/data/arquitectura.json', ...meta.sources];
    // Valores por defecto: sin ejecución, el código es un «contrato orientativo».
    const lessons = sourceLessons.map(lesson => ({...lesson,
      execution: lesson.execution ?? null, codeKind: lesson.codeKind ?? 'contrato-orientativo',
      guide: lesson.guide ?? null}));
    // Toda lección ejecutable debe traer carpeta, comando, resultado y pruebas que existan.
    for (const lesson of lessons) if (lesson.execution) {
      const value = lesson.execution;
      if (!value.cwd || !value.command || !value.expected || !value.argv?.length || !value.tests?.length) {
        throw new Error(`Contrato de ejecución incompleto: ${lesson.title}`);
      }
      for (const filename of value.tests) if (!fs.existsSync(path.resolve(here, '..', filename))) {
        throw new Error(`Prueba de lección ausente: ${filename}`);
      }
    }
    // Ningún módulo puede quedar por debajo del mínimo de lecciones declarado.
    if (lessons.length < extension.minimumLessonsPerModule) {
      throw new Error(`${module.key} solo tiene ${lessons.length} lecciones`);
    }
    const contextual = {...module,...meta};
    // Atajo legible para principiantes: ejecuta el mismo argv desde scripts/leccion.mjs.
    const atajo = (execution, index) => execution?.tests.every(file=>file.startsWith('replication/examples/ecosistema-app/'))
      ? {...execution, shortCommand:`npm --prefix replication/examples/ecosistema-app run leccion ${String(moduleIndex+1).padStart(2,'0')}.${index+1}`}
      : execution;
    return {...contextual, lessons:lessons.map((lesson,index)=>({...lesson, execution:atajo(lesson.execution,index),
      guide:lesson.guide ?? meta.sources[0],practice:practiceFor(contextual,lesson,index)}))};
  });
  // Las prácticas y los laboratorios solo pueden apuntar a módulos que existen.
  const known = new Set(modules.map(module => module.key));
  const practiceIds = new Set();
  for (const practice of engineering.practices) {
    if (practiceIds.has(practice.id)) throw new Error(`Práctica duplicada: ${practice.id}`);
    practiceIds.add(practice.id);
    for (const key of practice.modules) if (!known.has(key)) throw new Error(`Módulo desconocido en ${practice.id}: ${key}`);
    for (const field of ["title", "situation", "rule", "code", "verification", "limit"]) {
      if (!practice[field]) throw new Error(`Falta ${field} en ${practice.id}`);
    }
    if (!practice.steps?.length) throw new Error(`Faltan pasos en ${practice.id}`);
  }
  for (const lab of labs.labs) if (!known.has(lab.module)) throw new Error(`Laboratorio ${lab.id} usa módulo desconocido`);
  if (labs.labs.length !== 30) throw new Error(`Se esperaban 30 laboratorios y existen ${labs.labs.length}`);
  // Documento final; los totales se calculan, nunca se escriben a mano.
  const curriculum = {
    schemaVersion: "1.0.0",
    version: base.version,
    title: base.title,
    promise: base.promise,
    lessonModel: base.lessonModel,
    moduleCount: modules.length,
    lessonCount: modules.reduce((sum, module) => sum + module.lessons.length, 0),
    labCount: labs.labs.length,
    practiceCount: engineering.practices.length,
    practiceSource: engineering.source,
    practiceExample: engineering.example,
    modules,
    labs: labs.labs,
    practices: engineering.practices
  };
  fs.writeFileSync(path.join(here, "curriculum.json"), `${JSON.stringify(curriculum, null, 2)}\n`);
  // Mapa de contenido: dónde aparece cada módulo en la web y en el libro.
  const contentMap = {
    schemaVersion: "1.0.0",
    authorityFlow: ["especificación", "evidencia", "maestro y artículo", "currículo", "libro y sitio"],
    rule: "El libro y el sitio consumen el mismo currículo; las fases internas no forman la ruta pedagógica.",
    modules: modules.map((module, index) => ({
      number: index + 1,
      key: module.key,
      title: module.title,
      route: module.route,
      lessonRoutes: module.lessons.map((_, lessonIndex) => `/aprender/${module.key}/${lessonIndex + 1}`),
      checkpoint: module.checkpoint,
      sources: module.sources,
      bookSection: `Parte ${index + 1}: ${module.title}`,
      lessonCount: module.lessons.length,
      labIds: labs.labs.filter(lab => lab.module === module.key).map(lab => lab.id),
      practiceIds: engineering.practices.filter(practice => practice.modules.includes(module.key)).map(practice => practice.id)
    }))
  };
  fs.writeFileSync(path.join(here, "content-map.json"), `${JSON.stringify(contentMap, null, 2)}\n`);
  return curriculum;
}

// Uso como programa (no al importarlo desde otro script).
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const curriculum = buildCurriculum();
  console.log(`Currículo generado: ${curriculum.moduleCount} módulos, ${curriculum.lessonCount} lecciones y ${curriculum.labCount} laboratorios.`);
}
