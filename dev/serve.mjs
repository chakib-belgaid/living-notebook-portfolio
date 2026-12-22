// Serves a build the way GitHub Pages does: /x/ is x/index.html, and anything
// missing is a real 404 with the 404 page.
//   npm run preview -- [--port 5199] [folder]
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2), i = args.indexOf("--port"), port = Number(i < 0 ? 5199 : args.splice(i, 2)[1]);
const root = join(fileURLToPath(new URL("..", import.meta.url)), args.find((a) => !a.startsWith("-")) ?? "dist");
const types = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8", ".svg": "image/svg+xml", ".webp": "image/webp", ".png": "image/png", ".pdf": "application/pdf", ".woff2": "font/woff2" };
createServer(async (request, response) => {
  const path = normalize(decodeURIComponent(new URL(request.url, "http://x").pathname)), file = join(root, path.endsWith("/") ? path + "index.html" : path);
  const send = (status, name, body) => response.writeHead(status, { "Content-Type": types[extname(name)] ?? "application/octet-stream" }).end(body);
  try { send(200, file, await readFile(file)); }
  catch (error) {
    if (error.code === "EISDIR") return response.writeHead(301, { Location: path + "/" }).end();
    send(404, "404.html", await readFile(join(root, "404.html")).catch(() => "Not found"));
  }
}).listen(port, "127.0.0.1", () => console.log(`http://127.0.0.1:${port}/ serves ${root}`));
