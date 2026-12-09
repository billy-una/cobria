/**
 * Ruta /explorar: buscador sobre lecciones, patrones, laboratorios, prácticas,
 * talleres, casos, unidades iniciales y el proyecto integral.
 * Este componente corre en el servidor: arma el índice con learningIndex
 * (editorial/ep5/search.mjs, con pruebas) y se lo pasa al buscador de cliente. Así el
 * navegador recibe solo el índice, no las fuentes completas.
 */
import catalog from "../../public/catalogo.json";
import curriculum from "../../../editorial/curriculum.json";
import guide from "../../../editorial/c10/reader-guide.json";
import { learningIndex } from "../../../editorial/ep5/search.mjs";
import areas from "../../../editorial/ep3/areas.json";
import initial from "../../../editorial/ep2/recorrido.json";
import project from "../../../editorial/ep4/recorrido.json";
import { Buscador, type EntradaIndice } from "./buscador";

// Índice completo, calculado una vez al construir el sitio.
const indice: EntradaIndice[] = learningIndex(curriculum, catalog, guide, areas, initial, project);

export default function Page() {
  return <Buscador indice={indice} resumen={{
    lecciones: curriculum.lessonCount,
    practicas: curriculum.practiceCount,
    casos: areas.areas.length,
    unidades: initial.units.length,
  }} />;
}
