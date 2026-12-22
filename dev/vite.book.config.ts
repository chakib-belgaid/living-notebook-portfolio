// The pop-up book prototype, kept out of the production build.
// Dev:   npm run book
// Build: npm run book:build  (writes dist/book-preview, relative paths)
import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

const at = (p: string) => fileURLToPath(new URL(p, import.meta.url));
export default defineConfig({
  root: at("../book"),
  base: "./",
  publicDir: false,
  server: { fs: { allow: [at("..")] } },
  build: { outDir: at("../dist/book-preview"), emptyOutDir: true, chunkSizeWarningLimit: 800, assetsInlineLimit: 200_000 },
});
