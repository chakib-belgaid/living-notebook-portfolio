import type { APIContext } from "astro";
import base from "../llms.txt?raw";
import { pages, projects, studies } from "../posts";

/** The hand-written text, plus a line for each page and project it doesn't mention yet. */
export const GET = async ({ site }: APIContext) => {
  const full = (p: string) => new URL(p, site).href, flat = (s: string) => s.replace(/\*/g, "").replace(/\s+/g, " ").trim();
  const lines = (list: { name: string; to: string; says: string }[]) => list.filter((l) => !base.includes(`(${l.to})`)).map((l) => `- [${l.name}](${l.to}): ${flat(l.says)}\n`).join("");
  const add = (text: string, after: string, more: string) => {
    const at = text.indexOf("\n\n", text.indexOf(after) + after.length + 2); // the end of the list under that heading
    return text.slice(0, at + 1) + more + text.slice(at + 1);
  };
  const valley = lines((await projects()).map((p) => ({ name: p.data.en.name ?? p.data.name, to: full(`/#${p.id}`), says: `${p.data.en.ask} ${p.data.en.text.split(/\n\s*\n/)[0]}` })));
  const written = lines((await pages()).map((p) => ({ name: p.data.title, to: full(`/writing/${p.id}/`), says: p.data.description })));
  const cases = lines((await studies("en")).map((s) => ({ name: s.data.title, to: full(`/work/${s.slug}/`), says: s.data.description })));
  return new Response(add(add(base, "## Portfolio", valley + written), "## Case studies", cases), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
