// Ruta /documentacion: página del manual que muestra el módulo «documentacion» del currículo.
// Todo el contenido sale de editorial/curriculum.json; el diseño lo pone ManualPage (app/manual.tsx).
// Esta página solo elige el módulo: para cambiar textos, edite la fuente editorial, no este archivo.
import {ManualPage} from "../manual"; export default function Page(){return <ManualPage kind="documentacion"/>}
