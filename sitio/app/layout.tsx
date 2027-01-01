/**
 * Diseño raíz: envuelve todas las páginas del sitio.
 *
 * Define los metadatos comunes (título, descripción, Open Graph, iconos), carga
 * las hojas de estilo globales y escribe los datos estructurados de schema.org
 * para buscadores. Los títulos, la versión y el autor salen de
 * cobria-canonical.ts, que se genera desde la fuente canónica del repositorio.
 */
import type { Metadata } from "next";
import "./globals.css";
import "./manual.css";
// Última hoja: los componentes «Libreta de campo» (botones, fichas, índices y scroll).
import "./cuaderno.css";
import { cobria } from "./cobria-canonical";
import curriculum from "../../editorial/curriculum.json";

// Metadatos que heredan todas las páginas; cada página puede reemplazar título y descripción.
// metadataBase convierte rutas relativas (por ejemplo /og.png) en direcciones completas.
export const metadata: Metadata = {
  metadataBase: new URL("https://cobria-atlas.sectagpt.chatgpt.site"),
  title: cobria.titles.site,
  description: "Manuales de fundamentos, capas, patrones, bases de datos, calidad, operaciones, analítica, IA y arquitectura NoSQL reconstruible.",
  keywords: ["COBRIA", "patrones de diseño", "arquitectura de software", "NoSQL", "manual de programación", "software verificable"],
  openGraph: { type: "website", locale: "es_CR", title: cobria.titles.site, description: "Patrones, capas, datos, calidad y operaciones para construir software verificable.", url: "/", images: ["/og.png"] },
  twitter: { card: "summary_large_image", title: cobria.titles.site, description: "Guía abierta de patrones y software verificable.", images: ["/og.png"] },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Descripción del sitio, la obra y el curso en formato JSON-LD (schema.org).
  // Los buscadores la leen; no se muestra en pantalla.
  const datosEstructurados = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", name: cobria.titles.site, url: "https://cobria-atlas.sectagpt.chatgpt.site/", inLanguage: "es-CR", description: "Guía abierta de patrones, capas, datos y software verificable." },
      { "@type": "CreativeWork", name: "COBRIA", version: cobria.identity.ecosystemVersion, author: { "@type": "Person", name: cobria.identity.author }, license: "https://creativecommons.org/licenses/by/4.0/", url: "https://cobria-atlas.sectagpt.chatgpt.site/recursos", inLanguage: "es-CR" },
      { "@type": "Course", name: curriculum.title, description: curriculum.promise, inLanguage: "es-CR", numberOfCredits: 0, hasCourseInstance: { "@type": "CourseInstance", courseMode: "autodidacta", courseWorkload: `${curriculum.lessonCount} lecciones y ${curriculum.labCount} laboratorios` }, provider: { "@type": "Person", name: cobria.identity.author }, url: "https://cobria-atlas.sectagpt.chatgpt.site/comenzar" },
    ],
  };
  return (
    <html lang="es">
      <head>
        {/* eslint-disable-next-line @next/next/no-css-tags -- Hoja local sin transformación para conservar las rutas públicas de fuentes en Vinext. */}
        <link rel="stylesheet" href="/fonts/fonts.css" />
      </head>
      <body
        className="antialiased"
      >
        {/* Primer elemento con foco: permite saltar la navegación con el teclado. */}
        <a className="skip-link" href="#contenido">Saltar al contenido principal</a>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(datosEstructurados) }} />
        {children}
      </body>
    </html>
  );
}
