import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type ProxyOptions } from "vite";

export default defineConfig(({ mode }) => {
  // PH_* stay out of the bundle: no VITE_ prefix, and only this proxy reads them.
  const env = loadEnv(mode, process.cwd(), "PH_");
  // The app calls /api on its own origin, in dev and in the deployed build (Caddy serves both).
  const proxy: Record<string, ProxyOptions> = {
    "/api": { target: env.PH_API_URL || "http://localhost:8000", changeOrigin: true },
  };
  return {
    plugins: [
      // Before react(): it writes src/routeTree.gen.ts, which the app imports.
      tanstackRouter({ target: "react", autoCodeSplitting: true }),
      react(),
      babel({ presets: [reactCompilerPreset()] }),
      tailwindcss(),
    ],
    resolve: {
      tsconfigPaths: true,
    },
    server: { proxy },
    preview: { proxy },
  };
});
