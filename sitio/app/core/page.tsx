// Ruta /core: página del manual que muestra el módulo «core» del currículo.
// Todo el contenido sale de editorial/curriculum.json; el diseño lo pone ManualPage (app/manual.tsx).
// Esta página solo elige el módulo: para cambiar textos, edite la fuente editorial, no este archivo.
import {ManualPage} from "../manual"; export default function Page(){return <ManualPage kind="core"/>}
