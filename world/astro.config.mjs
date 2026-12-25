// The site: the painted valley, its case studies and the writing.
// Dev:     npm run dev
// Build:   npm run build      (writes dist, which is what goes live)
// Preview: npm run build:folder   (writes .qa/site, which opens from any folder)
import mdx from "@astrojs/mdx";
import { defineConfig } from "astro/config";
import { cp, readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const here = (p) => fileURLToPath(new URL(p, import.meta.url)), folder = !!process.env.FOLDER;
/** Files from before the valley whose addresses still have to work. */
const kept = ["CNAME", ".nojekyll", "robots.txt", "sw.js", "favicon.svg", "fonts", "resume", "assets/social/rattle-zlib-en.png"];
const keep = {
  name: "kept-files",
  hooks: {
    "astro:build:done": async ({ dir }) => {
      const out = fileURLToPath(dir);
      for (const f of kept) await cp(here(`../public/${f}`), join(out, f), { recursive: true });
      await cp(join(out, "llms.txt"), join(out, "llm.txt"));
    },
  },
};
/** Rewrites "/x/" as "../x/index.html", so a build opens from any folder. */
const relative = {
  name: "relative-links",
  hooks: {
    "astro:build:done": async ({ dir }) => {
      const root = fileURLToPath(dir);
      for (const f of await readdir(root, { recursive: true })) {
        if (!/\.(html|css)$/.test(f)) continue;
        const up = "../".repeat(f.split(/[\\/]/).length - 1) || "./", at = join(root, f), text = await readFile(at, "utf8");
        await writeFile(at, text.replace(/((?:href|src|srcset|data-when|component-url)="|url\(["']?|from ?"|import ?")\/(?!\/)/g, `$1${up}`)
          .replace(/href="(\.[^"#?]*\/)(?:\?[^"#]*)?(#[^"]*)?"/g, 'href="$1index.html$2"'));
      }
    },
  },
};
/** Small things travel inside the page's own files. The lettering, the opening pictures and the map don't: the words shouldn't wait for them. */
const inline = (file, content) => content.length < 200_000 && !/(opening|map)-/.test(file) && (folder || !/\.woff2$/.test(file));
export default defineConfig({
  site: "https://chakibbelgaid.com",
  srcDir: here("."),
  publicDir: here("./public"),
  outDir: here(folder ? "../.qa/site" : "../dist"),
  trailingSlash: "always",
  devToolbar: { enabled: false },
  i18n: { locales: ["en", "fr"], defaultLocale: "en" },
  // Wayrune isn't on GitHub Pages like the other games. This only leads to it: the game and its saves stay at that address.
  redirects: { "/live/": "/", "/fr/live/": "/fr/", "/wayrune/": "https://wayrune-playtest.chakib-belgaid.workers.dev/" },
  integrations: [mdx(), keep, ...(folder ? [relative] : [])],
  build: { assets: "assets", inlineStylesheets: "never" },
  markdown: { shikiConfig: { themes: { light: "github-light", dark: "github-dark" }, defaultColor: false } },
  vite: { build: { assetsInlineLimit: inline, chunkSizeWarningLimit: 800 }, server: { fs: { allow: [here("..")] } } },
});
