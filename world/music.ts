// Music and air. Every town has its own part of the Keeper's Song, all in one
// tempo, so the next part can take over on any bar line. Nothing is
// downloaded, and nothing sounds until the visitor asks.
import { Ensemble } from "./instruments";
import { arrange, bar, whistleCall, type District } from "./song";

/** In the order of `towns`. */
const parts: District[] = ["garden", "cistern", "bells", "tower", "sky", "roofs", "home"];
export type Air = { night: boolean; rain: number; wind: number };

export function openMusic(ctx: BaseAudioContext) {
  const band = new Ensemble(ctx), out = ctx.createGain(), limit = ctx.createDynamicsCompressor(), tune = band.part(), air = ctx.createGain();
  band.master.disconnect(); band.master.connect(limit); air.connect(limit); limit.connect(out); out.connect(ctx.destination);
  limit.threshold.value = -14; limit.ratio.value = 6; air.gain.value = 0.9;
  const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), d = noise.getChannelData(0);
  for (let i = 0, low = 0; i < d.length; i++) { low += (Math.random() * 2 - 1 - low) * 0.12; d[i] = low * 2.2; }
  const hiss = (type: BiquadFilterType, hz: number, q: number) => { const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.frequency.value = hz; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(air); s.start(); return { f, g }; };
  const river = hiss("bandpass", 480, 0.7), rain = hiss("highpass", 1500, 0.3), swell = ctx.createOscillator(), depth = ctx.createGain();
  swell.frequency.value = 0.11; depth.gain.value = 130; swell.connect(depth).connect(river.f.frequency); swell.start(); river.g.gain.value = 0.05;
  const chirp = (at: number, hz: number, bend: number, long: number, level: number, side: number) => { const o = ctx.createOscillator(), g = ctx.createGain(), p = ctx.createStereoPanner(); o.frequency.setValueAtTime(hz, at); o.frequency.exponentialRampToValueAtTime(hz * bend, at + long); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(level, at + long * 0.25); g.gain.linearRampToValueAtTime(0, at + long); p.pan.value = side; o.connect(g).connect(p).connect(air); o.start(at); o.stop(at + long + 0.02); };

  let next = ctx.currentTime + 0.1, town = -1, playing: District = "quay", now: Air = { night: false, rain: 0, wind: 8 };
  const turn: Partial<Record<District, number>> = {};
  return {
    town(n: number) { town = n; },
    air(a: Air) {
      now = a; const t = ctx.currentTime;
      rain.g.gain.setTargetAtTime(a.rain * 0.05, t, 1.5); river.g.gain.setTargetAtTime(0.045 + a.wind * 0.0006, t, 2); tune.gain.setTargetAtTime(a.night ? 0.62 : 0.85, t, 3);
    },
    /** The keeper's three notes, when a town wakes. */
    call() { for (const n of whistleCall()) band.play(tune, { ...n, level: 0.09 }, Math.max(ctx.currentTime + 0.05, next) + n.at); },
    /** Writes the bars due before `until`, a time on the audio clock. */
    ahead(until: number) {
      if (next < ctx.currentTime) next = ctx.currentTime + 0.08;
      for (; next < until; next += bar) {
        playing = town < 0 ? "quay" : parts[town];
        const i = turn[playing] ?? 0; turn[playing] = i + 1;
        for (const n of arrange(playing, i)) band.play(tune, n, next + n.at);
        const side = Math.random() * 1.4 - 0.7, at = next + Math.random() * bar;
        if (now.night) for (let k = 0; k < 9; k++) chirp(at + k * 0.055 + Math.floor(k / 3) * 0.12, 4300, 0.98, 0.04, 0.006, side);
        else if (now.rain < 0.2 && Math.random() < 0.6) for (let k = 0, n = 2 + Math.floor(Math.random() * 3); k < n; k++) chirp(at + k * 0.13, 2500 + Math.random() * 900, 1.35 - (k % 2) * 0.6, 0.09, 0.013, side);
      }
    },
    fade(to: number, seconds: number) { out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(to, ctx.currentTime, seconds / 3); },
    out,
    get part() { return playing; },
  };
}
