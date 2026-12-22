// Synthesized instruments, from Chakib's own game Borrowed Shapes.
import type { Note, Voice } from "./song";

// Render a small bank of original mono samples once, then transpose each
// instrument from its own register. No requests, decoding or streaming.
const roots: Record<Voice, number> = {
  whistle: 69,
  harp: 60,
  bow: 48,
  glass: 69,
  skin: 38,
  brush: 69,
};
const rate = 24000;
const tau = Math.PI * 2;
const { sin, exp } = Math;

function sample(ctx: BaseAudioContext, voice: Voice) {
  const hz = 440 * 2 ** ((roots[voice] - 69) / 12);
  const seconds = voice === "brush" || voice === "skin" ? 0.6 : 5;
  const buffer = ctx.createBuffer(1, seconds * rate, rate);
  const data = buffer.getChannelData(0);
  let seed = 113,
    air = 0,
    phase = 0;
  for (let i = 0; i < data.length; i++) {
    // Smooth breath and bow noise, repeatable on every playthrough.
    seed = (seed * 16807) % 2147483647;
    const raw = seed / 1073741824 - 1;
    air += (raw - air) * 0.26;
    const t = i / rate,
      p = tau * hz * t;
    switch (voice) {
      case "whistle": {
        const flutter = sin(tau * (4.7 * t + 0.08 * sin(7 * t)));
        const bend = 1 - 0.045 * exp(-t * 54) + 0.0038 * flutter * (1 - exp(-t * 4));
        phase += (tau * hz * bend) / rate;
        const breath = (0.064 * exp(-t * 17) + 0.017) * air;
        data[i] =
          (0.83 + 0.032 * flutter + breath) *
            (sin(phase) + 0.094 * sin(2 * phase) + 0.035 * sin(3 * phase)) +
          breath;
        break;
      }
      case "harp": {
        // String displacement and a brief, high pluck at the soundboard.
        data[i] =
          0.61 * exp(-1.38 * t) * sin(p) +
          0.26 * exp(-2.44 * t) * sin(p * 2.001) +
          0.14 * exp(-3.1 * t) * sin(p * 3.009) +
          0.09 * exp(-6.3 * t) * sin(p * 4.015) +
          exp(-55 * t) * (0.096 * sin(p * 6.03) + 0.12 * air);
        break;
      }
      case "bow": {
        phase += (tau * hz * (1 + 0.0033 * sin(29 * t) + 0.0012 * sin(5.2 * t))) / rate;
        data[i] =
          (0.56 * sin(phase) +
            0.22 * sin(2 * phase + 0.1) +
            0.16 * sin(3 * phase) +
            0.075 * sin(4 * phase + 0.41) +
            0.05 * sin(5 * phase) +
            0.035 * sin(7 * phase)) *
            (0.87 + 0.09 * sin(7 * t)) +
          0.09 * sin(1.004 * p) +
          0.012 * air;
        break;
      }
      case "glass":
        data[i] =
          exp(-1.05 * t) * (0.54 * sin(p) + 0.19 * sin(1.003 * p)) +
          0.19 * exp(-3.1 * t) * sin(2.71 * p) +
          0.11 * exp(-7 * t) * sin(4.09 * p);
        break;
      case "skin":
        data[i] = 0.81 * exp(-14 * t) * sin(p + 3.2 * (1 - exp(-62 * t))) + 0.34 * air * exp(-63 * t);
        break;
      case "brush":
        data[i] = (raw - air) * exp(-32 * t);
        break;
    }
  }
  return buffer;
}

function room(ctx: BaseAudioContext) {
  // A pair of different reflection patterns widens the small instruments.
  const impulse = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 1.85), ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate;
      if (t > 0.026) data[i] = (Math.random() * 2 - 1) * exp(-3.5 * t);
    }
  }
  const reverb = ctx.createConvolver();
  reverb.buffer = impulse;
  return reverb;
}

export class Ensemble {
  private bank = new Map<Voice, AudioBuffer>();
  private hall: ConvolverNode;
  readonly master: GainNode;
  constructor(private ctx: BaseAudioContext) {
    this.master = ctx.createGain();
    this.master.gain.value = 0.82;
    this.master.connect(ctx.destination);
    this.hall = room(ctx);
    const wet = ctx.createGain();
    wet.gain.value = 0.38;
    this.hall.connect(wet).connect(this.master);
  }

  part() {
    const channel = this.ctx.createGain();
    channel.connect(this.master);
    channel.connect(this.hall);
    return channel;
  }

  play(channel: GainNode, note: Note, start: number) {
    const { voice, pitch, level, pan } = note;
    let buffer = this.bank.get(voice);
    if (!buffer) {
      buffer = sample(this.ctx, voice);
      this.bank.set(voice, buffer);
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = 2 ** ((pitch - roots[voice]) / 12);
    const env = this.ctx.createGain();
    const stereo = this.ctx.createStereoPanner();
    stereo.pan.value = pan;
    const attack = voice === "bow" ? 0.37 : voice === "whistle" ? 0.048 : 0.006;
    const release = voice === "bow" ? 0.52 : voice === "whistle" ? 0.078 : 0.23;
    const end = start + Math.min(note.duration + release, buffer.duration / source.playbackRate.value);
    const gain = env.gain;
    gain.setValueAtTime(0, start);
    gain.linearRampToValueAtTime(level, start + attack);
    gain.setValueAtTime(level, end - release);
    gain.linearRampToValueAtTime(0, end);
    source.connect(env).connect(stereo).connect(channel);
    source.start(start);
    source.stop(end);
  }
}
