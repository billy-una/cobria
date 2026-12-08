// Configuración de Next.js (la usa Vinext). Fija la identidad de construcción a la versión
// para que dos construcciones de la misma candidata sean comparables.
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // La identidad de despliegue pertenece a la candidata, no a una ejecución
  // particular. Vinext la incorpora en los artefactos cliente y servidor.
  deploymentId: "cobria-ecosistema-1-0-0-rc12",
  generateBuildId: async () => "cobria-ecosistema-1-0-0-rc12",
};

export default nextConfig;
