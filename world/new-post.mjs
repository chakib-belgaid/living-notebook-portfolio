// npm run post -- "My title"   starts a draft in world/writing.
import { writeFile } from "node:fs/promises";

const title = process.argv.slice(2).join(" ").trim();
if (!title) { console.error('Give it a title: npm run post -- "My title"'); process.exit(1); }
const slug = title.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const now = new Date(), date = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
const file = new URL(`./writing/${slug}.md`, import.meta.url);
await writeFile(file, `---\ntitle: ${JSON.stringify(title)}\ndescription: "One or two sentences on what it says."\ndate: ${date}\ndraft: true\n---\n\nStart here.\n`, { flag: "wx" });
console.log(`Started world/writing/${slug}.md\nSee it with: npm run dev, then /writing/${slug}/\nRemove "draft: true" when it is ready, then draw its share card: npm run build && npm run share-cards -- ${slug}`);
