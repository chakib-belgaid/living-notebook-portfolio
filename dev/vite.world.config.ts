// The sketched world prototype, kept out of the production build.
// Dev:   npm run world
// Build: npm run world:build  (writes dist/world-preview, relative paths)
import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

const at = (p: string) => fileURLToPath(new URL(p, import.meta.url));
export default defineConfig({
  root: at("../world"),
  base: "./",
  publicDir: false,
  server: { fs: { allow: [at("..")] } },
  build: { outDir: at("../dist/world-preview"), emptyOutDir: true, chunkSizeWarningLimit: 800, assetsInlineLimit: 200_000 },
});
