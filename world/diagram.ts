/** The light markup of project files: *italic*, **bold**, and typographic apostrophes. */
export const light = (s: string) => s.trim().replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/'/g, "’").replace(/\s*\n\s*/g, " ").replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\*(.+?)\*/g, "<i>$1</i>");

/** Two to four steps as boxes and arrows, in the style of the drawn ones. The last box is the colored one. */
export function draw(steps: string[], fr: boolean) {
  const n = steps.length, GAP = 26, w = (316 - GAP * (n - 1)) / n, most = Math.floor((w - 8) / 7.2);
  let tall = 0;
  const boxes = steps.map((step, i) => {
    const lines: string[] = [];
    for (const word of step.trim().split(/\s+/)) { const last = lines.at(-1); if (last !== undefined && `${last} ${word}`.length <= most) lines[lines.length - 1] += ` ${word}`; else lines.push(word); }
    if (lines.length > 4 || lines.some((l) => l.length > most + 1)) throw new Error(`The step "${step}" is too long for a diagram of ${n} boxes. Lines hold about ${most} letters.`);
    const x = 2 + i * (w + GAP), h = Math.max(54, lines.length * 15 + 24), end = x + w + GAP - 4; tall = Math.max(tall, h + 16);
    return `<rect x="${x.toFixed(1)}" y="${75 - h / 2}" width="${w.toFixed(1)}" height="${h}" rx="7"${i === n - 1 ? ' class="key"' : ""}/>${lines.map((l, k) => `<text x="${(x + w / 2).toFixed(1)}" y="${(79 + (k - (lines.length - 1) / 2) * 15).toFixed(1)}" text-anchor="middle">${light(l)}</text>`).join("")}`
      + (i < n - 1 ? `<path d="M${(x + w + 3).toFixed(1)} 75L${end.toFixed(1)} 75M${(end - 6).toFixed(1)} 71.6L${end.toFixed(1)} 75L${(end - 6).toFixed(1)} 78.4"/>` : "");
  });
  const said = `${fr ? "Schéma" : "Diagram"}. ${steps.map((s) => light(s)).join(fr ? ", puis " : ", then ")}.`.replace(/"/g, "&quot;");
  return `<svg viewBox="0 ${75 - tall / 2} 320 ${tall}" role="img" aria-label="${said}">${boxes.join("")}</svg>`;
}
