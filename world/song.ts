// The Keeper's Song, from Chakib's own game Borrowed Shapes. Only the part that
// chose a scene from the game's puzzles is left out.
// Pitch numbers are MIDI notes. One bar has two groups of three eighths.
export const eighth = 0.365;
export const bar = 6 * eighth;
export const call = [69, 74, 71] as const; // A, D, B
export const answer = 67; // G
export type Voice = "whistle" | "harp" | "bow" | "glass" | "skin" | "brush";

export type Note = {
  voice: Voice;
  pitch: number;
  at: number;
  duration: number;
  level: number;
  pan: number;
};

// Open voicings leave a gap between the bass and the travelling melody.
const chords = {
  G: [43, 50, 59, 62, 67, 69, 74],
  Bm: [47, 54, 59, 62, 66, 71, 74],
  C: [36, 48, 55, 59, 64, 67, 74],
  D: [38, 50, 57, 62, 66, 69, 76],
  Em: [40, 47, 55, 59, 64, 67, 71],
  Am: [45, 52, 57, 60, 64, 67, 72],
  F: [41, 48, 57, 60, 65, 69, 72],
  Gd: [38, 50, 55, 59, 62, 67, 71],
};
type Chord = keyof typeof chords;
type Arrangement = {
  harmony: Chord[];
  pluck: number[];
  melody: string[];
  lead: "whistle" | "glass" | "harp";
  pan: number;
  pulse?: number[];
  strings?: boolean;
};

const question = "A4 - D5 B4 - .";
const rest = ". . . . . .";
// A dot is a breath and a dash carries the preceding note. Parts enter and
// leave in pairs of bars. The keeper's call always leaves room for an answer.
const parts = {
  courtyard: {
    harmony: ["Em", "C", "Gd", "D", "Em", "Bm", "C", "D"],
    pluck: [1, 0, 0, 3, 5, 0],
    melody: [
      question,
      rest,
      ". D5 - E5 D5 .",
      "A4 - - . . .",
      ". . B4 D5 - .",
      "F#4 - . . A4 .",
      "E4 - - . . .",
      rest,
    ],
    lead: "whistle",
    pan: -0.16,
  },
  quay: {
    harmony: ["G", "D", "Em", "C", "Am", "G", "C", "D"],
    pluck: [2, 0, 4, 5, 0, 3],
    melody: [
      "B4 - A4 D5 - .",
      ". E5 D5 A4 - .",
      "B4 - - . . .",
      rest,
      "A4 C5 E5 - D5 .",
      "B4 - A4 . D4 .",
      "E4 - . D4 E4 .",
      "F#4 - - . . .",
    ],
    pulse: [0, 3, 5],
    lead: "whistle",
    pan: 0.12,
  },
  roofs: {
    harmony: ["C", "G", "D", "Em", "C", "Am", "Gd", "D"],
    pluck: [3, 4, 6, 2, 4, 5],
    melody: [
      ". E5 D5 G5 - .",
      ". D5 B4 A4 - .",
      "F#4 A4 D5 - E5 .",
      "B4 - . . . .",
      ". . G4 E5 - D5",
      "C5 A4 - E4 - .",
      "D4 - G4 B4 A4 .",
      "A4 - - . . .",
    ],
    pulse: [0, 2, 3, 4, 5],
    lead: "whistle",
    pan: 0.24,
  },
  cistern: {
    harmony: ["Am", "Em", "F", "C", "Am", "Bm", "Em", "Em"],
    pluck: [1, 0, 0, 0, 3, 0],
    melody: [
      ". . A4 E5 - .",
      "B4 - - . . .",
      ". A4 . . C5 .",
      "E5 - . . . .",
      ". . . E5 D5 .",
      "B4 - A4 . F#4 .",
      "E4 - - . . .",
      rest,
    ],
    strings: true,
    lead: "glass",
    pan: -0.32,
  },
  bells: {
    harmony: ["Bm", "G", "C", "D", "Em", "Bm", "Am", "Gd"],
    pluck: [2, 0, 5, 4, 0, 0],
    melody: [
      "F#4 - - . B4 .",
      ". . A4 D5 - .",
      "E5 - . . . .",
      rest,
      question,
      ". . . . F#4 .",
      "E4 - A4 . C5 .",
      "B4 - - . . .",
    ],
    strings: true,
    lead: "glass",
    pan: 0.32,
  },
  garden: {
    harmony: ["C", "D", "G", "Em", "C", "G", "Am", "D"],
    pluck: [2, 3, 5, 4, 6, 5],
    melody: [
      "E5 - D5 B4 - .",
      "A4 . F#4 A4 D5 .",
      "B4 - - . A4 .",
      "E4 - . . . .",
      "E4 G4 A4 E5 - D5",
      "B4 A4 . D5 - .",
      "C5 - B4 A4 - E4",
      "D4 - - . . .",
    ],
    lead: "whistle",
    strings: true,
    pan: -0.2,
  },
  sky: {
    harmony: ["G", "C", "Em", "Bm", "Am", "C", "Gd", "D"],
    pluck: [3, 0, 5, 6, 4, 0],
    melody: [
      "D5 - G5 B5 - .",
      ". G5 . E5 - .",
      ". . . D5 B4 .",
      "F#4 - . . . .",
      "E5 - C5 A4 - .",
      ". . B4 D5 - E5",
      "G5 - - . . .",
      rest,
    ],
    lead: "harp",
    pan: 0.12,
    strings: true,
  },
  tower: {
    harmony: ["Em", "Gd", "C", "D"],
    pluck: [1, 0, 0, 0, 0, 0],
    melody: ["B4 - . . . .", ". . . A4 - .", "E4 - . . . .", rest],
    lead: "glass",
    strings: true,
    pan: 0.1,
  },
  home: {
    harmony: ["G", "C", "G", "D", "Em", "C", "Gd", "G"],
    pluck: [2, 3, 5, 4, 6, 3],
    melody: [
      "G4 - - - . .",
      ". E4 G4 B4 D5 .",
      "G5 - D5 B4 - .",
      "A4 - - . . .",
      question,
      "G4 - . E4 G4 A4",
      "B4 - A4 D5 - B4",
      "G4 - - - . .",
    ],
    strings: true,
    lead: "whistle",
    pan: 0.2,
  },
} satisfies Record<string, Arrangement>;

export type District = keyof typeof parts;
function pitch(text: string) {
  const scale = "C D EF G A B";
  return 12 * (Number(text.at(-1)) + 1) + scale.indexOf(text[0]) + Number(text[1] === "#");
}

export function whistleCall(): Note[] {
  return call.map((pitch, i) => ({
    voice: "whistle",
    pitch,
    at: [0, 2, 3][i] * eighth,
    duration: [1.65, 0.84, 1.85][i] * eighth,
    level: 0.13,
    pan: -0.16,
  }));
}

export function arrange(district: District, index: number): Note[] {
  const part: Arrangement = parts[district];
  const row = index % part.harmony.length;
  const chord = chords[part.harmony[row]];
  const variation = Math.floor(index / part.harmony.length) % 3;
  const notes: Note[] = [];
  function add(voice: Voice, pitch: number, step: number, span: number, level: number, pan = 0) {
    notes.push({ voice, pitch, at: step * eighth, duration: span * eighth, level, pan });
  }

  // On the first breath, all that reaches the courtyard is a distant whistle.
  if (district === "courtyard" && index === 0) return whistleCall();
  const response = district === "home" && index === 0;
  const quiet = district === "tower" || district === "courtyard";
  if (part.strings || variation === 1) add("bow", chord[0], 0, 6.7, quiet ? 0.044 : 0.073, -0.13);
  if (!quiet && (part.strings || variation === 2)) add("bow", chord[2], 0.22, 6.3, 0.038, 0.34);
  if (!part.strings || response) add("harp", chord[0], 0, 5.7, 0.115, -0.1);

  for (const [step, finger] of part.pluck.entries()) {
    if (!finger || (variation === 2 && step % 2 === 1)) continue;
    const strength = step % 3 === 0 ? 0.081 : 0.049;
    add("harp", chord[finger], step + (step % 2 ? 0.04 : 0), 3.8, strength, step % 2 ? 0.29 : -0.26);
  }
  for (const step of part.pulse ?? []) {
    if (step % 3 === 0) add("skin", step ? 42 : 38, step, 0.82, step ? 0.047 : 0.085);
    else add("brush", 69, step, 0.35, 0.034, 0.27);
  }

  // On alternate verses let the glass echo the contour an octave above,
  // or leave a few bars for the tide and the sounds of the player's steps.
  const line = part.melody[row].split(" ");
  if (variation === 2 && row % 4 >= 2) return notes;
  for (let step = 0; step < line.length; step++) {
    if (line[step] === "." || line[step] === "-") continue;
    let length = 1;
    while (line[step + length] === "-") length++;
    const key = response ? answer : pitch(line[step]);
    const lead = variation === 1 ? "glass" : part.lead;
    add(lead, key, step, length - 0.12, response ? 0.145 : 0.103, part.pan);
    if ((variation === 1 || district === "home") && length > 1)
      add("harp", key + 12, step + 0.08, length + 1, 0.042, -part.pan);
  }
  return notes;
}
