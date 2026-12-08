// Ruta /comenzar/preparar: cuatro pasos para instalar Node.js, descargar el código,
// abrir la terminal en la carpeta y comprobar con una prueba que todo funciona.
import type {Metadata} from 'next';
import Link from 'next/link';
import {SiteFrame} from '../../site-frame';
import {CopyCode} from '../../copy-code';

// Direcciones y comandos que se muestran; se definen una vez para no repetirlos en el texto.
const repositorio = 'https://github.com/billy-una/cobria';
const zip = `${repositorio}/archive/refs/heads/main.zip`;
const comprobar = 'npm --prefix replication/examples/ecosistema-app test';
const primeraPractica = 'npm --prefix replication/examples/ecosistema-app run leccion 01.1';

export const metadata:Metadata={title:'Prepara tu equipo · COBRIA',description:'Instala Node.js, descarga el código de COBRIA, abre la terminal en su carpeta y comprueba que todo funciona.',alternates:{canonical:'/comenzar/preparar'}};

export default function Preparar(){
  return <SiteFrame><div className="page-shell lesson-page preparar-equipo"><article>
    <header><p className="eyebrow">Antes de la primera lección</p><h1>Prepara tu equipo</h1><p className="lead">Cuatro pasos. Al terminar tendrás el código de COBRIA en tu computadora y una prueba que confirma que funciona. No necesitas cuentas, contraseñas, bases de datos ni servicios en la nube.</p></header>

    <ol className="preparar-pasos">
      <li id="paso-1"><h2>Instala Node.js</h2>
        <p>Node.js es el programa que ejecuta los ejemplos de COBRIA, escritos en JavaScript. Descarga la versión <strong>LTS</strong> desde <a href="https://nodejs.org/es/download">nodejs.org</a> e instálala como cualquier otro programa. Necesitas la versión 22.13 o una más reciente.</p>
        <p>Después abre una <strong>terminal</strong>, la ventana donde se escriben órdenes. En macOS se llama Terminal (búscala con <kbd>Cmd</kbd> + <kbd>Espacio</kbd>); en Windows, Terminal o PowerShell; en Linux, Terminal. Si ya estaba abierta antes de instalar, ciérrala y ábrela otra vez. Escribe:</p>
        <CopyCode code="node --version"/>
        <p className="preparar-espera"><strong>Debes ver</strong> un número que empieza por <code>v22.13</code> o mayor, por ejemplo <code>v24.2.0</code>.</p>
      </li>

      <li id="paso-2"><h2>Descarga el código</h2>
        <p>El código se publica en GitHub con licencia Apache 2.0. No necesitas una cuenta para descargarlo. Elige una de las dos formas:</p>
        <div className="preparar-opciones">
          <div><h3>Sin instalar nada más</h3><p>Descarga el archivo comprimido y descomprímelo donde quieras trabajar, por ejemplo en Documentos. Obtendrás la carpeta <code>cobria-main</code>.</p><a className="primary" href={zip}>Descargar el código (ZIP)</a></div>
          <div><h3>Si ya usas Git</h3><p>Clona el repositorio. Obtendrás la carpeta <code>cobria</code> y podrás traer las actualizaciones con <code>git pull</code>.</p><CopyCode code={`git clone ${repositorio}.git`}/></div>
        </div>
      </li>

      <li id="paso-3"><h2>Abre la terminal en esa carpeta</h2>
        <p>Todos los comandos de la guía se escriben desde la carpeta del código. Escribe <code>cd</code> seguido de un espacio, arrastra la carpeta a la ventana de la terminal y pulsa <kbd>Enter</kbd>. En Windows también puedes abrir la carpeta, hacer clic derecho en un espacio vacío y elegir «Abrir en Terminal».</p>
        <p>Comprueba que estás en el lugar correcto. En macOS y Linux escribe <code>ls</code>; en Windows, <code>dir</code>:</p>
        <CopyCode code="ls"/>
        <p className="preparar-espera"><strong>Debes ver</strong>, entre otros, <code>README.md</code>, <code>editorial</code> y <code>replication</code>.</p>
      </li>

      <li id="paso-4"><h2>Comprueba que todo funciona</h2>
        <p>Este comando ejecuta las pruebas de la aplicación de ejemplo. No hace falta <code>npm install</code>: la aplicación no usa paquetes externos.</p>
        <CopyCode code={comprobar}/>
        <p className="preparar-espera"><strong>Debes ver</strong> una lista de pruebas con ✔ y, al final, <code>fail 0</code>.</p>
        <p>Listo. Haz tu primera práctica con su atajo; cada lección que tiene práctica muestra el suyo:</p>
        <CopyCode code={primeraPractica}/>
      </li>
    </ol>

    <section className="preparar-problemas"><h2>Si algo no sale</h2><dl>
      <div><dt>La terminal dice que no reconoce <code>node</code> o <code>npm</code></dt><dd>Node.js no quedó instalado o la terminal se abrió antes de instalarlo. Ciérrala, ábrela de nuevo y repite <code>node --version</code>.</dd></div>
      <div><dt>Aparece <code>ENOENT</code> o «Could not read package.json»</dt><dd>La terminal no está en la carpeta del código. Repite el paso 3 y comprueba que ves <code>replication</code>.</dd></div>
      <div><dt>Windows dice que la ejecución de scripts está deshabilitada</dt><dd>PowerShell bloquea el atajo <code>npm</code>. Escribe <code>npm.cmd</code> en su lugar, por ejemplo <code>npm.cmd --prefix replication/examples/ecosistema-app test</code>.</dd></div>
      <div><dt>Al final aparece <code>fail</code> con un número mayor que 0</dt><dd>Lee el primer mensaje de error, no solo la última línea. Si descargaste el código sin cambiarlo, vuelve a descargarlo y repite la prueba.</dd></div>
    </dl></section>

    <nav className="preparar-siguiente" aria-label="Continuar"><Link className="primary" href="/aprender/inicio/1">Empezar la lección 1</Link><Link className="secondary" href="/comenzar/desde-cero">Nunca he programado: taller desde cero</Link></nav>
  </article></div></SiteFrame>;
}
