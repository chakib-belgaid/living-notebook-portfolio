// Every page grows its own root from its name: same words, same drawing.
type Limb = { d: string; w: number; c: number; t: number; l: number };
type Blot = { x: number; y: number; r: number; c: number; t: number };

export function sprout(name: string, wide = 900, tall = 220) {
  let h = 2166136261;
  for (const c of name) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const r = () => { h = Math.imul(h ^ (h >>> 15), 2246822519) + 0x9e3779b9; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
  const limbs: Limb[] = [], blots: Blot[] = [], first = Math.floor(r() * 4), f = (n: number) => n.toFixed(1);
  function grow(x: number, y: number, a: number, w: number, t: number, deep: number, c: number) {
    let d = `M${f(x)} ${f(y)}`, l = 0;
    const steps = deep ? 3 + Math.floor(r() * 3) : 40;
    for (let i = 0; i < steps && x < wide - 30; i++) {
      if (deep && (y < 20 || y > tall - 20)) break;
      const s = (deep ? 24 : Math.min(62, wide / 7)) * (0.7 + r() * 0.6);
      // Drift back to the middle, so nothing leaves the paper.
      a += (r() - 0.5) * 0.8 - (y / tall - 0.5) * (deep ? 0.5 : 1.3) - (deep ? 0 : a * 0.35);
      const mx = x + Math.cos(a) * s * 0.5 + (r() - 0.5) * 9, my = y + Math.sin(a) * s * 0.5 + (r() - 0.5) * 9;
      x += Math.cos(a) * s; y += Math.sin(a) * s; l += s;
      d += `Q${f(mx)} ${f(my)} ${f(x)} ${f(y)}`;
      if (deep < 3 && r() < (deep ? 0.5 : 0.95)) grow(x, y, a + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.7), w * (0.45 + r() * 0.2), t + l / 420, deep + 1, r() < 0.3 ? (c + 1) % 5 : c);
    }
    limbs.push({ d, w, c, t, l });
    if (deep && r() < 0.6) blots.push({ x, y, r: 4 + r() * 9, c: (c + 1 + Math.floor(r() * 3)) % 5, t: t + l / 420 });
  }
  grow(-10, tall * (0.4 + r() * 0.2), 0, 17, 0, 0, first);
  return { limbs: limbs.reverse(), blots, wide, tall };
}
