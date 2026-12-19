/* The narrative's hold on the floating island (driven from document scroll and
   clickable building pins). Maps each chapter to its spotlighted landmark,
   camera pose, and construction progress. */
import type { Garden } from "../scene";
import type { ChapterId, MotionPreference, Phase, SceneSpot } from "./model";

export type { ChapterId, MotionPreference } from "./model";
export type FocusSpot = SceneSpot;
export type Stage = Phase;

export const stageProgress: Readonly<Record<Stage, number>> = {
  sketch: 0,
  blueprint: 0.33,
  build: 0.66,
  bloom: 1,
};

export interface ScenePose {
  /** Island growth progress 0-1. */
  progress: number;
  /** Landmark to spotlight, or null for the whole floating island. */
  focus: FocusSpot | null;
  /** Shifts the island on screen, as fractions of the view. */
  shift: readonly [number, number];
  /** Scales the framed view around the focus point (higher = tighter spotlight). */
  room: number;
  /** Luminous ground ring & spotlight marker around a named landmark. */
  mark?: FocusSpot | null;
}

export interface ScenePoseCue extends ScenePose {
  chapter: ChapterId;
  stage: Stage;
  portrait: Partial<ScenePose>;
  wide: Partial<ScenePose>;
}

export type HostKind = "wide" | "portrait";

/** On wide layouts the reading card sits on the left, so every pose shifts right
 * into the open sky stage; portrait slots are centered. */
export const HOST_SHIFT: Readonly<Record<HostKind, readonly [number, number]>> = {
  wide: [0.16, 0],
  portrait: [0, 0],
};

const cue = (
  chapter: ChapterId,
  stage: Stage,
  pose: ScenePose,
  portrait: Partial<ScenePose> = {},
  wide: Partial<ScenePose> = {},
): ScenePoseCue => ({
  chapter,
  stage,
  ...pose,
  portrait,
  wide,
});

/* Chapter -> floating island story arc:
   Ideas (Sketch 0.0) -> Architecture (Blueprint 0.30) -> Solid engineering
   (Build 0.60) -> Living products & measurement (0.78 -> 0.94) -> Serene
   living garden in Bloom (1.0). Every project spotlights its own landmark. */
export const sceneCues: Readonly<Record<ChapterId, ScenePoseCue>> = {
  // Opening: the floating island as a serene hand-sketched idea on twilight drafting paper.
  intro: cue(
    "intro",
    "sketch",
    { progress: 0, focus: null, shift: [0, 0.04], room: 1.0, mark: null },
    { shift: [0, 0.05], room: 1.04 },
    { shift: [0.02, 0.03], room: 1.02 },
  ),
  // Flagship 1: MCQ Scan — glowing Blueprint framing the AI Operations Hub.
  "mcq-scan": cue(
    "mcq-scan",
    "blueprint",
    { progress: 0.3, focus: "mcq-scan", shift: [0.01, -0.04], room: 0.68, mark: "mcq-scan" },
    { shift: [0, -0.05], room: 0.72 },
    { shift: [0.02, -0.04], room: 0.62 },
  ),
  // Flagship 2: Leastward — Build phase solidifying the Vault Permission Gate & golden seals.
  leastward: cue(
    "leastward",
    "build",
    { progress: 0.6, focus: "leastward", shift: [0.01, -0.04], room: 0.68, mark: "leastward" },
    { shift: [0, -0.06], room: 0.72 },
    { shift: [0.02, -0.04], room: 0.62 },
  ),
  // Flagship 3: Whisperbook — living foliage & warm lamplight around the Reading Pavilion.
  whisperbook: cue(
    "whisperbook",
    "build",
    { progress: 0.78, focus: "whisperbook", shift: [0, -0.04], room: 0.64, mark: "whisperbook" },
    { shift: [0, -0.04], room: 0.68 },
    { shift: [0.01, -0.05], room: 0.58 },
  ),
  // Flagship 4: pyRAPL, pyJoules & Wattch — cascading waterfall & Energy Observatory.
  "energy-tools": cue(
    "energy-tools",
    "build",
    { progress: 0.87, focus: "wattch", shift: [0.02, -0.04], room: 0.62, mark: "wattch" },
    { shift: [0.02, -0.03], room: 0.66 },
    { shift: [0.02, -0.03], room: 0.56 },
  ),
  areobot: cue("areobot", "build",
    { progress: 0.89, focus: "areobot", shift: [0, 0], room: 1, mark: "areobot" }),
  innovation: cue("innovation", "build",
    { progress: 0.91, focus: "innovation", shift: [0, 0], room: 1, mark: "innovation" }),
  mcpfs: cue("mcpfs", "build",
    { progress: 0.93, focus: "mcpfs", shift: [0, 0], room: 1, mark: "mcpfs" }),
  // Journey: The 4-level Central Career Tower rising through lush greenery.
  about: cue(
    "about",
    "build",
    { progress: 0.94, focus: "about", shift: [0.02, -0.02], room: 0.74, mark: "about" },
    { shift: [0, -0.02], room: 0.76 },
    { shift: [0.03, -0.02], room: 0.66 },
  ),
  // Contact: Full living floating garden in Bloom, welcoming conversation at the postbox terrace.
  contact: cue(
    "contact",
    "bloom",
    { progress: 1, focus: "contact", shift: [0, 0.02], room: 0.62, mark: "contact" },
    { shift: [0, 0.02], room: 0.64 },
    { shift: [0.01, 0.02], room: 0.56 },
  ),
};

export type CueRef = ChapterId | ScenePoseCue;

export interface SceneAdapterState {
  chapter: ChapterId | null;
  progress: number;
  focus: FocusSpot | null;
  held: boolean;
  preference: MotionPreference;
  host: HostKind;
}

export interface SceneAdapter {
  setPhase(progress: number): void;
  snapTo(target: { progress: number; focus?: CueRef | null }): void;
  focus(target: CueRef | null): void;
  frame(top: number, bottom: number): void;
  hold(): void;
  release(): void;
  setMotionPreference(preference: MotionPreference): void;
  setHost(host: HostKind): void;
  go(chapter: ChapterId, options?: { immediate?: boolean }): void;
  isSettled(): boolean;
  onSettled(callback: () => void): () => void;
  state(): SceneAdapterState;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export function poseFor(ref: CueRef, host: HostKind): ScenePoseCue {
  const base = typeof ref === "string" ? sceneCues[ref] : ref;
  return { ...base, ...(host === "portrait" ? base.portrait : base.wide) };
}

export function createSceneAdapter(garden: Garden, host: HostKind = "wide"): SceneAdapter {
  let preference: MotionPreference = "normal";
  let held = false;
  let chapter: ChapterId | null = null;
  let progress = 0;
  let focusRef: CueRef | null = null;
  const still = () => preference !== "normal";
  const applyMotion = () => {
    garden.setMotion(still());
    garden.setAmbient(!held && !still());
  };
  const applyFocus = (ref: CueRef | null) => {
    focusRef = ref;
    const [dx, dy] = HOST_SHIFT[host];
    if (!ref) {
      garden.focus(null, dx, dy, 1);
      garden.hover(null);
      return;
    }
    const pose = poseFor(ref, host);
    // Keep every landmark in view on the wide map. In a narrow inline slot
    // use a close-up of just the project whose text the visitor is reading.
    if (host === "wide") garden.focus(null, dx, dy, pose.stage === "sketch" ? 1.17 : 1);
    else garden.focus(pose.focus, pose.shift[0] + dx, pose.shift[1] + dy, pose.room);
    garden.hover(pose.mark ?? null);
  };
  const applyProgress = (p: number) => {
    progress = clamp01(p);
    garden.setProgress(progress, false);
  };
  applyMotion();
  return {
    setPhase(p) {
      applyProgress(p);
      if (still()) garden.snap();
    },
    snapTo({ progress: p, focus }) {
      applyProgress(p);
      if (focus !== undefined) applyFocus(focus);
      garden.snap();
    },
    focus(ref) {
      applyFocus(ref);
      if (still()) garden.snap();
    },
    frame(top, bottom) {
      garden.frame(top, bottom);
      if (still()) garden.snap();
    },
    hold() {
      held = true;
      applyMotion();
    },
    release() {
      held = false;
      applyMotion();
    },
    setMotionPreference(value) {
      preference = value;
      applyMotion();
    },
    setHost(value) {
      if (value === host) return;
      host = value;
      if (focusRef !== null || chapter !== null) {
        applyFocus(focusRef);
        garden.snap();
      }
    },
    go(id, options = {}) {
      chapter = id;
      const cue = sceneCues[id];
      applyProgress(cue.progress);
      applyFocus(id);
      if (options.immediate || still()) garden.snap();
    },
    isSettled: () => garden.isSettled(),
    onSettled: (callback) => garden.onSettled(callback),
    state: () => ({
      chapter,
      progress,
      focus: focusRef ? poseFor(focusRef, host).focus : null,
      held,
      preference,
      host,
    }),
  };
}
