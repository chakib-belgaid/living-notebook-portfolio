/** The homepage's English source copy, grounded strictly in verified facts from
 * docs/handoff/sketchbook-to-house/CONTENT_AND_EVIDENCE.md, public/llms.txt,
 * and public/resume/. French translations live in src/translations.ts.
 * Build-time safe: no browser globals. */
import type { Action, Chapter, ChapterId } from "./model.ts";

export const owner = "Chakib Belgaid";
export const email = "chakib.belgaid@gmail.com";

export const links = {
  bpLogSource: "https://github.com/chakib-belgaid/bp-tracker",
  whisperbookSource: "https://github.com/whisperbook-app/whisperbook-android",
  whisperbookModel: "https://huggingface.co/chakibmed/literary-speaker-attribution-ettin-150m",
  pyRAPL: "https://github.com/powerapi-ng/pyRAPL",
  pyJoules: "https://github.com/powerapi-ng/pyJoules",
  whispbookStudio: "https://github.com/whisperbook-app/whispbook",
  pocketTts: "https://github.com/chakib-belgaid/pocket-tts-android-benchmark",
  speculativeDecoding: "https://github.com/chakib-belgaid/speculative-decoding-mlx",
  linkedIn: "https://www.linkedin.com/in/chakib-belgaid/",
  huggingFace: "https://huggingface.co/chakibmed",
  email: `mailto:${email}`,
} as const;

export const cv = {
  en: "/resume/chakib-belgaid-product-engineer-en.pdf",
  fr: "/resume/chakib-belgaid-product-engineer-fr.pdf",
} as const;

export const cases = {
  whispbook: { href: "/work/whispbook/", hrefFr: "/fr/work/whispbook/" },
  wattch: { href: "/work/wattch/", hrefFr: "/fr/work/wattch/" },
  mcqScan: { href: "/work/mcq-scan/", hrefFr: "/fr/work/mcq-scan/" },
  agentDiet: { href: "/work/mcq-scan/#agentdiet", hrefFr: "/fr/work/mcq-scan/#agentdiet" },
} as const;

const cvAction = (label: string): Action => ({ label, type: "download", href: cv.en, hrefFr: cv.fr });
const linkedIn: Action = { label: "LinkedIn", type: "contact", href: links.linkedIn };
const huggingFace: Action = { label: "Hugging Face", type: "contact", href: links.huggingFace };

export const identity = {
  name: owner,
  role: "Applied AI & Product Engineer, Ph.D. in Software Engineering",
  promise: "From first sketch to living AI.",
  statement: "I am Chakib Belgaid, an Applied AI and Product Engineer (Ph.D.). Scroll to watch this blueprint grow into a living island, or click any landmark to inspect a project.",
} as const;

export const site = {
  title: "Chakib Belgaid, Ph.D. | Applied AI & Product Engineer",
  description: `${identity.role}. ${identity.promise}`,
  ogDescription: `${identity.role}. Flagship work: MCQ Scan multi-agent platform, AgentDiet, Whisperbook, and pyRAPL, pyJoules & Wattch.`,
} as const;

/** Verified product screenshots that open in the native <dialog> lightbox (src/evidence.ts). */
export interface EvidenceImage {
  title: string;
  image: string;
  alt: string;
  caption: string;
  url: string;
  width: number;
  height: number;
}

export const evidenceImages: Record<string, EvidenceImage> = {
  whisperbook: {
    title: "Whisperbook Android",
    image: "/assets/projects/whisperbook/now-playing.webp",
    alt: "Whisperbook Android now-playing screen showing active speaker, chapter controls, and offline playback state.",
    caption: "The original Android prototype shows the current speaker, chapter and offline playback status.",
    url: "https://github.com/whisperbook-app/whisper-book",
    width: 941,
    height: 1672,
  },
  wattch: {
    title: "Wattch Core",
    image: "/assets/projects/wattch/energy-tests.png",
    alt: "Wattch Core Energy Tests surface in VS Code displaying deterministic demo runs with energy domain and budget columns.",
    caption: "Energy Tests surface rendered from a deterministic demo run; synthetic values illustrate the workflow, not physical hardware energy.",
    url: "https://github.com/chakib-belgaid/wattch-core",
    width: 1440,
    height: 900,
  },
};

export const chapters: Chapter[] = [
  {
    id: "intro",
    short: "Overview",
    meta: "Idea · Sketch",
    title: identity.promise,
    body: [identity.statement],
    actions: [
      { label: "See my work", type: "section", href: "#mcq-scan", primary: true },
    ],
    scene: { phase: "sketch", focus: null, progress: 0, framing: { desktop: "world", portrait: "world" }, poster: "sketch" },
  },
  {
    id: "mcq-scan",
    short: "MCQ Scan",
    meta: "Blueprint · Lead AI Engineer · 2024–present",
    title: "MCQ Scan",
    summary: "Production multi-agent workflows and structured LLM outputs.",
    body: [
      "I lead a production no-code multi-agent platform from API architecture and frontend integration to GCP serverless deployment. For Store Chat, I integrated LM Format Enforcer with vLLM and Pydantic validation to enforce business rules, and built compiled serverless packaging for client-cloud hosting without sharing source.",
    ],
    metrics: [
      { value: "60%", label: "faster end-to-end workflows (internal)" },
      { value: "97%", label: "structurally valid requests (internal)" },
      { value: "95%", label: "semantic accuracy per attribute (internal)" },
    ],
    preview: {
      kind: "diagram",
      diagramId: "mcq-scan",
      caption: "Workflow graph, model routing, constrained decoding, and compiled serverless GCP delivery.",
    },
    evidence: {
      text: "I coordinate a two-person technical team under the CTO. The 60% processing-time reduction, 97% per-request structural validity, and 95% per-attribute semantic accuracy are internal evaluations rather than public benchmarks. Client source and visuals remain private.",
      kinds: ["internal-account"],
    },
    actions: [
      { label: "Read MCQ Scan case study", type: "case", ...cases.mcqScan, primary: true },
    ],
    scene: { phase: "blueprint", focus: "mcq-scan", progress: 0.3, framing: { desktop: "focus", portrait: "focus" }, poster: "mcq-scan" },
  },
  {
    id: "agentdiet",
    short: "AgentDiet",
    meta: "Build · MCQ Scan · France 2030 / Hyper Open X grant (2026)",
    title: "AgentDiet",
    summary: "Checking what an AI agent may do right where the tool runs.",
    body: [
      "AI agents often receive broader access than a task requires. I conceived AgentDiet around signed Biscuit tokens, delegations that can only narrow, and local Datalog checks before tool execution. I built the Python and FastAPI demonstrator and prepared the technical proposal, market analysis, and budget.",
    ],
    metrics: [
      { value: "2026", label: "Hyper Open X grant (France 2030)" },
      { value: "Local", label: "Biscuit & Datalog tool checks" },
    ],
    preview: {
      kind: "diagram",
      diagramId: "agentdiet",
      caption: "Signed Biscuit token narrowing through attenuated delegation before local tool verification.",
    },
    evidence: {
      text: "The Python and FastAPI demonstrator validates simulated authorizations; MCP and A2A protocol integration is the project target. Company code is not public.",
      kinds: ["internal-account"],
    },
    actions: [
      { label: "Read AgentDiet notes", type: "case", ...cases.agentDiet, primary: true },
    ],
    scene: { phase: "build", focus: "agentdiet", progress: 0.6, framing: { desktop: "focus", portrait: "focus" }, poster: "agentdiet" },
  },
  {
    id: "whisperbook",
    short: "Whisperbook",
    meta: "Android · Personal project",
    title: "Whisperbook",
    summary: "Who’s speaking on this page?",
    body: [
      "I wanted to listen to novels on walks and hear a different voice for each character. I built an Android reader with four Rust components. When the dialogue leaves the speaker unclear, a model I fine-tuned can suggest a name or leave the line unassigned.",
    ],
    metrics: [
      { value: "98.6%", label: "precision at 31.7% coverage on Pride and Prejudice" },
      { value: "80 s", label: "to rank speakers on the phone’s NPU, vs 498 s on CPU" },
    ],
    preview: {
      kind: "image",
      evidenceKey: "whisperbook",
      caption: "Playback and voice controls in the original Android prototype.",
    },
    evidence: {
      text: "I timed speaker ranking for The Age of Innocence on a Nothing Phone (3). The current app runs offline with installed voices. Downloads, HTTPS imports and optional processing on a paired computer use the network. The modular app is available as source code.",
      kinds: ["public-code", "public-evaluation", "product-capture"],
    },
    actions: [
      { label: "Read Android case study", type: "case", ...cases.whispbook, primary: true },
      { label: "Source", type: "source", href: links.whisperbookSource },
      { label: "Speaker ranker", type: "source", href: links.whisperbookModel },
    ],
    scene: { phase: "build", focus: "whisperbook", progress: 0.78, framing: { desktop: "focus", portrait: "focus" }, poster: "whisperbook" },
  },
  {
    id: "energy-tools",
    short: "Energy tools",
    meta: "Measured · Ph.D. research & open-source tools",
    title: "pyRAPL, pyJoules & Wattch",
    summary: "Inspectable software energy traces for everyday engineering.",
    body: [
      "Know what you measured before optimizing it. With my Inria research team, I designed pyRAPL and pyJoules to measure CPU and GPU energy in Python experiments. Permission limits and macOS work later led to Wattch, separating privileged acquisition from replayable developer traces.",
    ],
    metrics: [
      { value: "3 tools", label: "pyRAPL, pyJoules, and Wattch Core" },
      { value: "Traces", label: "CLI, Python, and VS Code workflows" },
    ],
    preview: {
      kind: "image",
      evidenceKey: "wattch",
      caption: "Deterministic demo output in VS Code Energy Tests (synthetic workflow values).",
    },
    evidence: {
      text: "I designed pyRAPL and pyJoules and built them with the research team. Wattch Core's Rust implementation is AI-assisted (Python is my strongest language). Hardware interval readings cover device activity and do not automatically isolate one function; no native RAPL overhead comparison is linked yet.",
      kinds: ["public-code", "synthetic-illustration"],
    },
    actions: [
      { label: "Read Wattch case study", type: "case", ...cases.wattch, primary: true },
      { label: "pyJoules", type: "source", href: links.pyJoules },
      { label: "pyRAPL", type: "source", href: links.pyRAPL },
    ],
    scene: { phase: "build", focus: "wattch", progress: 0.87, framing: { desktop: "focus", portrait: "focus" }, poster: "wattch" },
  },
  {
    id: "about",
    short: "Journey",
    meta: "Craft · 2014–present",
    title: "From startup code to measured AI",
    body: [
      "Across a serious-games startup, a Ph.D. in software energy, industrial research, and applied AI leadership, the habit stayed the same: build software people rely on, understand the system underneath, and verify the claim.",
    ],
    actions: [
      { ...cvAction("Download CV"), primary: true },
      linkedIn,
      huggingFace,
    ],
    scene: { phase: "build", focus: "about", progress: 0.94, framing: { desktop: "wide", portrait: "wide" }, poster: "about" },
  },
  {
    id: "contact",
    short: "Contact",
    meta: "Bloom · Living garden",
    title: "Let’s talk about what you’re building.",
    body: [
      "Hiring an Applied AI or Product Engineer? Tell me about the problem, the people it serves, and the constraints you are working with.",
    ],
    actions: [
      { label: "Email me", type: "contact", href: links.email, primary: true },
      linkedIn,
      huggingFace,
      cvAction("Download CV"),
    ],
    scene: { phase: "bloom", focus: "contact", progress: 1, framing: { desktop: "wide", portrait: "wide" }, poster: "bloom" },
  },
];

export const chapter = (id: ChapterId) => chapters.find(c => c.id === id)!;

/** Career milestones: hovering or focusing each lights up its floor on the central tower (highlightPath 0..3). */
export const timeline = [
  {
    step: 0,
    years: "2014–2018",
    place: "Funecs",
    text: "Co-founder and CTO of a serious-games startup. Led six employees and two interns, shipped two Unity games after winning Ooredoo T-Start, and reached 300,000+ unique subscribers in a 2016 campaign.",
  },
  {
    step: 1,
    years: "2018–2022",
    place: "University of Lille / Inria",
    text: "Ph.D. in software engineering on measuring and improving software energy use, alongside research tooling.",
  },
  {
    step: 2,
    years: "2022–2024",
    place: "Inria & Qarnot Computing",
    text: "Research engineer adapting the HWPC energy sensor to Qarnot’s cloud infrastructure.",
  },
  {
    step: 3,
    years: "2024–present",
    place: "MCQ Scan",
    text: "Lead AI Engineer coordinating a two-person technical team across multi-agent platforms, APIs, interfaces, and cloud delivery.",
  },
] as const;

/** Compact AI and lab experiments (collapsed in native <details> inside Journey, keeping #bplog and #workshop reachable). */
export const notebook = {
  heading: "Compact AI & lab experiments",
  entries: [
    {
      id: "bplog",
      title: "BP Log",
      text: "Offline browser OCR for blood-pressure monitors: a 54 KB plain-JS CNN (10,123 parameters) reaching 91% full reads on 55 development photos and 99.5% on 187 held-out digits.",
      href: links.bpLogSource,
      label: "Code & evaluation",
    },
    {
      title: "Whispbook web studio",
      text: "Self-hosted React and FastAPI studio for editing documents, casting voices, and rendering audiobook chapters locally.",
      href: links.whispbookStudio,
      label: "Source",
    },
    {
      title: "Pocket TTS on Android",
      text: "Published on-device INT8 speech generation benchmark running on an older OnePlus 6T phone.",
      href: links.pocketTts,
      label: "Source",
    },
    {
      title: "Speculative decoding on Apple Silicon",
      text: "Published negative result comparing draft-model decoding in MLX, documenting where short outputs made it slower.",
      href: links.speculativeDecoding,
      label: "Source",
    },
  ],
} as const;

/** Phase stills' alt text for accessible static and fallback views. */
export const posterAlt = {
  sketch: "Pencil-sketched floating island in a quiet twilight sky, ready to grow from blueprint to living garden.",
  "mcq-scan": "Luminous cyan architectural blueprint of the AI Operations Hub on the floating island.",
  agentdiet: "Solidified AgentDiet Permission Gate on the floating island, a security archway with three descending golden token seals.",
  whisperbook: "Reading Pavilion on the floating island with warm lamplight, open book roof, and emerging green foliage.",
  wattch: "Energy Observatory on the floating island beside the cascading waterfall, live energy recorder, and lush trees.",
  about: "Central terraced tower on the floating island rising through four levels from ground arch to vine-covered rooftop.",
  bloom: "The floating island in full serene bloom with lush green foliage, cascading waterfall, glowing lanterns, and front postbox terrace.",
} as const;
