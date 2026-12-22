// npm run new        asks what to add, then writes its files as a draft.
// npm run new -- article "My title"
// npm run new -- project "My project" valley phone
// npm run new -- case "My project" valley
import { mkdir, readdir, writeFile } from "node:fs/promises";
import { createInterface } from "node:readline/promises";
import { places, shelf } from "./places.ts";

const here = (p) => new URL(p, import.meta.url), given = process.argv.slice(2);
const talk = given.length ? null : createInterface({ input: process.stdin, output: process.stdout });
const stop = (why) => { console.error(why); process.exit(1); };
/** The next word of the command, or a question. A number or a name picks from a list. */
async function ask(question, options) {
  const list = options?.map((o, i) => `  ${i + 1}. ${o[0]}${o[1] ? `  (${o[1]})` : ""}`).join("\n");
  const said = (given.length ? given.shift() : talk ? await talk.question(list ? `${question}\n${list}\n> ` : `${question}\n> `) : "").trim();
  if (!options) return said || stop(`${question} It can't stay empty.`);
  return options.find((o, i) => o[0] === said.toLowerCase() || String(i + 1) === said)?.[0] ?? stop(`${question}\n${list}\n"${said}" isn't one of them.`);
}
const kind = await ask("What are you adding?", [["article", "something you want to write"], ["project", "a new building in one of the towns"], ["case", "a full case study"]]);
const title = await ask(kind === "article" ? "Its title?" : "Its name?"), quoted = JSON.stringify(title);
const slug = title.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || stop("The name needs a letter or a number.");
const now = new Date(), date = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
const write = (path, text) => writeFile(here(path), text, { flag: "wx" }).then(() => console.log(`Started world/${path.slice(2)}`), (e) => stop(e.code === "EEXIST" ? `world/${path.slice(2)} is there already.` : e.message));
const town = () => ask("In which town?", places.map((p) => [p.key, p.name]));
let see;

if (kind === "article") {
  await write(`./writing/${slug}.md`, `---\ntitle: ${quoted}\ndescription: "One or two sentences on what it says."\ndate: ${date}\ndraft: true\n---\n\nStart here.\n`);
  see = `/writing/${slug}/`;
}
if (kind === "project") {
  if ([...(await readdir(here("./projects"))).map((f) => f.replace(/\.\w+$/, "")), "contact", "notebook"].includes(slug)) stop(`There is a "${slug}" in the valley already.`);
  const where = await town(), stands = await ask("Which building?", shelf.map((s) => [s]));
  const words = (l, t) => `${l}:
  ask: ${t[0]}
  text: |
    ${t[1]}

    ${t[2]}
  diagram: [${t[3]}]
  caption: ${t[4]}
`;
  await write(`./projects/${slug}.yaml`, `name: ${quoted}
town: ${where}
stands: ${stands}
draft: true # take this line out when it is ready
links:
  - { to: "https://github.com/chakib-belgaid", label: Source }
# Also possible: figure: "42%" here, with a line "figure: what it counts" in each language;
# "honest: what is missing" in each language; your own drawing in ${slug}.svg instead of the diagram.

${words("en", ["The question it answers?", "What it does, in one or two sentences.", "What I did, or what surprised me.", "First step, Second step, Result", "What the drawing shows."])}
${words("fr", ["La question à laquelle il répond ?", "Ce qu'il fait, en une ou deux phrases.", "Ce que j'ai fait, ou ce qui m'a surpris.", "Première étape, Deuxième étape, Résultat", "Ce que montre le dessin."])}`);
  see = `/?lang=en#${slug}`;
}
if (kind === "case") {
  const key = await town(), place = places.find((p) => p.key === key), order = (await readdir(here("./work"), { withFileTypes: true })).filter((d) => d.isDirectory()).length + 1;
  const { french } = await import("./fr.ts"); await mkdir(here(`./work/${slug}`), { recursive: true });
  const page = (name, w) => `---
title: ${quoted}
ask: ${w[0]}
description: ${w[1]}
town: { id: ${place.id}, place: ${name}, at: 40 }
order: ${order}
updated: ${date}
draft: true
part: ${w[2]}
state: ${w[3]}
figures: []
links: []
---

${w[4]}

## ${w[5]}

${w[6]}
`;
  await write(`./work/${slug}/en.mdx`, page(place.name, ["The question it answers?", "The short answer, in one or two sentences.", "What I did, and with whom.", "What works today, and what doesn't.", "Where it started.", "What was hard", "Then what happened."]));
  await write(`./work/${slug}/fr.mdx`, page(french(place.name), ["La question à laquelle il répond ?", "La réponse courte, en une ou deux phrases.", "Ce que j'ai fait, et avec qui.", "Ce qui marche aujourd'hui, et ce qui ne marche pas.", "Le point de départ.", "Ce qui était difficile", "Et ce qui s'est passé."]));
  see = `/work/${slug}/`;
}
talk?.close();
console.log(`\n1. See it as you write:  npm run dev, then http://127.0.0.1:4321${see}\n2. When it is ready:     take out the line "draft: true"${kind === "case" ? " in both files" : ""}\n3. Draw its pictures:    npm run pictures\n4. Commit and push. It goes live when it reaches main.`);
