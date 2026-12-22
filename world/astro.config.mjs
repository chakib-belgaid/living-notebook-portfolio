// The sketched world and its writing. Kept out of the production build for now.
// Dev:   npm run world
// Build: npm run world:build  (writes dist/world-preview, relative links)
import mdx from "@astrojs/mdx";
import { defineConfig } from "astro/config";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
/** Rewrites "/x" as "../x", so a build opens from any folder. */
const relative = {
  name: "relative-links",
  hooks: {
    "astro:build:done": async ({ dir }) => {
      const root = fileURLToPath(dir);
      for (const f of await readdir(root, { recursive: true })) {
        if (!/\.(html|css)$/.test(f)) continue;
        const up = "../".repeat(f.split(/[\\/]/).length - 1) || "./", at = join(root, f), text = await readFile(at, "utf8");
        await writeFile(at, text.replace(/((?:href|src|srcset|data-when|component-url)="|url\(["']?|from ?"|import ?")\/(?!\/)/g, `$1${up}`));
      }
    },
  },
};
export default defineConfig({
  site: "https://chakibbelgaid.com",
  srcDir: here("."),
  publicDir: here("./public"),
  outDir: here("../dist/world-preview"),
  trailingSlash: "always",
  devToolbar: { enabled: false },
  integrations: [mdx(), relative],
  build: { assets: "assets", inlineStylesheets: "never" },
  markdown: { shikiConfig: { themes: { light: "github-light", dark: "github-dark" }, defaultColor: false } },
  vite: { build: { assetsInlineLimit: 200_000, chunkSizeWarningLimit: 800 }, server: { fs: { allow: [here("..")] } } },
});
