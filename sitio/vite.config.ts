/**
 * Configuración de construcción (Vite) del sitio.
 * - vinext: compila la aplicación con la API de Next.js (App Router) sobre Vite;
 * - sites: integra la plataforma de alojamiento descrita en .openai/hosting.json;
 * - cloudflare: ejecuta el Worker (worker/index.ts) también en desarrollo local.
 */
import { sites } from "@openai/sites-vite-plugin";
import vinext from "vinext";
import { defineConfig } from "vite";
import hostingConfig from "./.openai/hosting.json" with { type: "json" };

const { r2 } = hostingConfig;

// Configuración del Worker local: punto de entrada, compatibilidad con Node y los
// recursos enlazados (archivos estáticos y, si existe, almacenamiento R2).
const localBindingConfig = {
  main: "./worker/index.ts",
  compatibility_flags: ["nodejs_compat"],
  // La política de rutas y seguridad también debe envolver los archivos estáticos.
  assets: {
    binding: "ASSETS",
    run_worker_first: true,
    html_handling: "none" as const,
    not_found_handling: "none" as const,
  },
  r2_buckets: r2
    ? [
        {
          binding: r2,
          bucket_name: "site-creator-r2",
        },
      ]
    : [],
};

export default defineConfig(async () => {
  // Guarda el estado de Wrangler y Miniflare dentro del proyecto. Son ajustes de
  // herramientas, no secretos; las variables de la aplicación van en archivos .env* ignorados.
  process.env.WRANGLER_WRITE_LOGS ??= "false";
  process.env.WRANGLER_LOG_PATH ??= ".wrangler/logs";
  process.env.MINIFLARE_REGISTRY_PATH ??= ".wrangler/registry";

  // Wrangler lee la ruta de su registro al importar el complemento: por eso se importa después.
  const { cloudflare } = await import("@cloudflare/vite-plugin");

  return {
    plugins: [
      vinext(),
      sites(),
      cloudflare({
        viteEnvironment: { name: "rsc", childEnvironments: ["ssr"] },
        config: localBindingConfig,
      }),
    ],
  };
});
