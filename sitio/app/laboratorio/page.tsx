/**
 * Ruta /laboratorio: laboratorios del currículo con búsqueda, filtro por módulo y marca
 * personal de «hecho». Este componente corre en el servidor y pasa al cliente solo
 * los campos que la lista muestra; el currículo completo no viaja al navegador.
 */
import curriculum from "../../../editorial/curriculum.json";
import { Laboratorios, type Laboratorio } from "./laboratorios";

const todos: Laboratorio[] = curriculum.labs.map((lab) => ({
  id: lab.id, module: lab.module, title: lab.title, objective: lab.objective,
  steps: lab.steps, expected: lab.expected, prerequisites: lab.prerequisites,
  command: lab.command, verificationScope: lab.verificationScope, solution: lab.solution,
}));
const modulos = curriculum.modules.map((item) => ({ key: item.key, title: item.title }));

export default function Page() {
  return <Laboratorios todos={todos} modulos={modulos} />;
}
