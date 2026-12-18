/** English homepage copy. Project evidence is linked from the chapters and
 * notebook. French translations live in src/translations.ts.
 * Build-time safe: no browser globals. */
import type { Action, Chapter, ChapterId } from "./model.ts";

export const owner = "Chakib Belgaid";
export const email = "chakib.belgaid@gmail.com";

export const links = {
  leastward: "https://leastward.dev/",
  leastwardSource: "https://github.com/Mcqscan/leastward",
  areobot: "https://github.com/chakib-belgaid/terraforming-mars/blob/d7e1460a46b541a63550b1b87781baff4560c672/ml/NOTEBOOK.md#L25-L53",
  areobotPlay: "https://areobot.onrender.com/",
  areobotWeights: "https://huggingface.co/chakibmed/areobot",
  innovation: "https://github.com/innovation-gift/innovation",
  innovationWeb: "https://github.com/innovation-gift/innovation-client",
  innobot: "https://github.com/innovation-gift/innobot/blob/main/docs/TRAINING_REPORT.md",
  mcpfs: "https://github.com/openai/mcpfs/pull/39",
  wattch: "https://github.com/chakib-belgaid/wattch",
  wattchDocs: "https://chakibbelgaid.com/wattch/",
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
  leastward: { href: "/work/mcq-scan/#leastward", hrefFr: "/fr/work/mcq-scan/#leastward" },
} as const;

const cvAction = (label: string): Action => ({ label, type: "download", href: cv.en, hrefFr: cv.fr });
const linkedIn: Action = { label: "LinkedIn", type: "contact", href: links.linkedIn };
const huggingFace: Action = { label: "Hugging Face", type: "contact", href: links.huggingFace };

export const identity = {
  name: owner,
  role: "Applied AI & Product Engineer, Ph.D. in Software Engineering",
  promise: "I build things because I get curious.",
  statement: "A novel I wanted to hear on a walk became an Android app. A board game became a reinforcement learning experiment. A question about electricity became my PhD.",
} as const;

export const site = {
  title: "Chakib Belgaid, Ph.D. | Applied AI & Product Engineer",
  description: `${identity.role}. ${identity.promise}`,
  ogDescription: `${identity.role}. AI agents at MCQ Scan, on-device speech with Whisperbook, energy measurement with Wattch and reinforcement learning with Areobot.`,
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
    url: links.wattch,
    width: 1440,
    height: 900,
  },
};

/** Observed v4 win rates against v3. Each row covers games with and without
 * card drafting, from the held-out evaluation in links.areobot. */
export const areobotResults = [
  { players: 2, draft: 57.3, noDraft: 56.2 },
  { players: 3, draft: 38.2, noDraft: 38.9 },
  { players: 4, draft: 34.4, noDraft: 31.8 },
  { players: 5, draft: 24.0, noDraft: 27.9 },
] as const;

export const notebook = {
  heading: "From my notebook",
  featured: {
    title: "Is winning one game in three any good?",
    text: "At a table of four, I’ll take it. I trained Areobot, my Terraforming Mars opponent, over 11,200 games. Then I gave v4 one seat and v3 all the others for 1,536 new games.",
    caption: "Areobot v4 win rate against v3. In a draft, players pick a card and pass the rest around the table.",
    detail: "The model runs inside the game server. On my M5, a decision took 3.38 ms on average after warm-up using ONNX and WebAssembly.",
    label: "Training notes and results",
  },
  entries: [
    {
      title: "Why did my bot make moves that did nothing?",
      text: "People playing my Innovation bot noticed it often activated cards for no effect. An audit confirmed it: about a quarter of its activations changed nothing. I let it test a move without seeing hidden cards and added a small penalty for wasted moves. On the same 40 starting deals, wasted activations fell from 25.6% to 5.4%. Against the old version, the new one won 62.5% of two-player games.",
      href: links.innobot,
      label: "innobot training report",
    },
    {
      title: "What if the book never says who spoke?",
      text: "Hearing the wrong character deliver a line breaks the spell. I gave Whisperbook the option to say “I don’t know.” In one test on 97 passages, it got 50 attributions right and left 47 undecided.",
      href: "https://github.com/whisperbook-app/whisperbook-speaker-model/blob/main/docs/phase-1.md#L103-L116",
      label: "Whisperbook evaluation",
    },
    {
      title: "Could I beat a simple baseline?",
      text: "I tried to isolate the extra power a program draws on a busy machine. Across 15 steady-state measurements in one Wattch experiment, my estimator had a mean absolute error of 0.715 W. The simpler baseline did better at 0.621 W.",
      href: links.wattch,
      label: "Wattch source",
    },
  ],
  archive: [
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

export const chapters: Chapter[] = [
  {
    id: "intro",
    short: "Overview",
    meta: "AI systems engineer · PhD in software engineering",
    title: identity.promise,
    body: [identity.statement],
    actions: [
      { label: "See my work", type: "section", href: "#mcq-scan", primary: true },
      { label: "My notebook", type: "section", href: "#workshop" },
    ],
    scene: { phase: "sketch", focus: null, progress: 0, framing: { desktop: "world", portrait: "world" }, poster: "sketch" },
  },
  {
    id: "mcq-scan",
    short: "MCQ Scan",
    meta: "Blueprint · Lead AI Engineer · 2024–present",
    title: "MCQ Scan",
    summary: "AI agents for advertising and retail.",
    body: [
      "I built and deployed a suite of agents in a client’s Google Cloud environment. Their ad operations team adopted it. For Store Chat, a shopping assistant, I used constrained decoding to keep requests valid and added checks for impossible combinations of clothing attributes.",
    ],
    metrics: [
      { value: "60%", label: "less processing time per workflow (internal)" },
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
    scene: { phase: "blueprint", focus: "mcq-scan", progress: 0.3, framing: { desktop: "world", portrait: "focus" }, poster: "mcq-scan" },
  },
  {
    id: "leastward",
    short: "Leastward",
    meta: "Build · MCQ Scan · France 2030 / Hyper Open X grant (2026)",
    title: "Leastward",
    summary: "Should an agent be able to use every tool it can see?",
    body: [
      "I started this project at MCQ Scan as AgentDiet. I designed the authorization model, built the Python and FastAPI demo and wrote the proposal that secured funding. Today, Leastward lets an MCP server check which tools an agent may call and with which arguments.",
    ],
    metrics: [
      { value: "2026", label: "Hyper Open X grant (France 2030)" },
      { value: "Local", label: "Biscuit & Datalog tool checks" },
    ],
    preview: {
      kind: "diagram",
      diagramId: "leastward",
      caption: "Each delegation can narrow the permissions in the signed token. The server checks them before running the tool.",
    },
    evidence: {
      text: "The original demo simulated authorization decisions. The public project now includes a Rust core and a Python package. An agent can narrow the permissions in a signed Biscuit token before passing it on.",
      kinds: ["internal-account", "public-code"],
    },
    actions: [
      { label: "Visit Leastward", type: "source", href: links.leastward, primary: true },
      { label: "Source", type: "source", href: links.leastwardSource },
      { label: "Project history", type: "case", ...cases.leastward },
    ],
    scene: { phase: "build", focus: "leastward", progress: 0.6, framing: { desktop: "world", portrait: "focus" }, poster: "leastward" },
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
      text: "I timed speaker ranking for The Age of Innocence on a Nothing Phone (3). The current app runs offline with installed voices. Since version 2.2, it installs voices and models as separate packs. Downloads, HTTPS imports and optional processing on a paired computer use the network. The modular app is available as source code.",
      kinds: ["public-code", "public-evaluation", "product-capture"],
    },
    titleLinks: [
      { label: "Case study", type: "case", ...cases.whispbook },
      { label: "Source", type: "source", href: links.whisperbookSource },
    ],
    actions: [
      { label: "Speaker ranker", type: "source", href: links.whisperbookModel },
    ],
    scene: { phase: "build", focus: "whisperbook", progress: 0.78, framing: { desktop: "world", portrait: "focus" }, poster: "whisperbook" },
  },
  {
    id: "energy-tools",
    short: "Wattch",
    title: "Wattch",
    summary: "How much energy did that line of code use?",
    body: [
      "During my PhD, I designed pyRAPL and pyJoules and built them with my team at Inria. The hard part is figuring out how much of a machine’s energy use belongs to your code. I built Wattch so you can go back to the raw readings and check.",
    ],
    preview: {
      kind: "image",
      evidenceKey: "wattch",
      caption: "Deterministic demo output in VS Code Energy Tests (synthetic workflow values).",
    },
    evidence: {
      text: "Hardware counters include other work running at the same time. Wattch separates data collection from analysis so I can test different estimates against the same trace. Version 0.6.2 also reads NVIDIA GPUs and Apple Silicon and adds Java, JavaScript and Go clients. I used AI coding assistants for the Rust implementation.",
      kinds: ["public-code", "synthetic-illustration"],
    },
    titleLinks: [
      { label: "Case study", type: "case", ...cases.wattch },
      { label: "Source", type: "source", href: links.wattch },
    ],
    actions: [{ label: "Documentation", type: "source", href: links.wattchDocs }],
    scene: { phase: "build", focus: "wattch", progress: 0.87, framing: { desktop: "world", portrait: "focus" }, poster: "wattch" },
  },
  {
    id: "areobot",
    short: "Areobot",
    title: "Areobot",
    summary: notebook.featured.title,
    body: [notebook.featured.text, "You can play it in your browser at three levels, from a rule-based bot to v4. The free server can take a minute to wake up."],
    actions: [
      { label: "Play Areobot", type: "source", href: links.areobotPlay, primary: true },
      { label: notebook.featured.label, type: "source", href: links.areobot },
      { label: "Model weights", type: "source", href: links.areobotWeights },
    ],
    scene: { phase: "build", focus: "areobot", progress: 0.89, framing: { desktop: "world", portrait: "focus" }, poster: "areobot" },
  },
  {
    id: "innovation",
    short: "Innovation",
    title: "Innovation Engine",
    summary: "What did the other player know?",
    body: ["I built Innovation Engine to replay a card game move by move. Each seat sees its own version of a turn: you see the card you drew, I only see that you drew one. On top of it I built a web table for friends and bots, and trained innobot, a neural opponent."],
    actions: [
      { label: "Engine source", type: "source", href: links.innovation },
      { label: "Web table source", type: "source", href: links.innovationWeb },
      { label: "innobot training report", type: "source", href: links.innobot },
    ],
    scene: { phase: "build", focus: "innovation", progress: 0.91, framing: { desktop: "world", portrait: "focus" }, poster: "innovation" },
  },
  {
    id: "mcpfs",
    short: "mcpfs",
    title: "mcpfs",
    summary: "Which tools should an agent see?",
    body: ["I proposed per-server filters for OpenAI’s mcpfs. An agent can search the tools it needs while the rest stay out of its directory and search results."],
    actions: [{ label: "My mcpfs pull request", type: "source", href: links.mcpfs }],
    scene: { phase: "build", focus: "mcpfs", progress: 0.93, framing: { desktop: "world", portrait: "focus" }, poster: "mcpfs" },
  },
  {
    id: "about",
    short: "Journey",
    meta: "My path since 2014",
    title: "I keep coming back to games.",
    body: [
      "I started out making games for a living. Today I build AI systems, and I still make time for games. One of my favourite ways to learn a new technique is to give it a seat at the table.",
    ],
    actions: [
      { ...cvAction("Download CV"), primary: true },
      linkedIn,
      huggingFace,
    ],
    scene: { phase: "build", focus: "about", progress: 0.94, framing: { desktop: "world", portrait: "wide" }, poster: "about" },
  },
  {
    id: "contact",
    short: "Contact",
    meta: "Bloom · Living garden",
    title: "What are you trying to figure out?",
    body: [
      "I’m interested in research engineering roles in on-device AI, model evaluation and software energy measurement. If you’re working on one of those problems, I’d like to hear about it.",
    ],
    actions: [
      { label: "Email me", type: "contact", href: links.email, primary: true },
      linkedIn,
      huggingFace,
      cvAction("Download CV"),
    ],
    scene: { phase: "bloom", focus: "contact", progress: 1, framing: { desktop: "world", portrait: "wide" }, poster: "bloom" },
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

/** Phase stills' alt text for accessible static and fallback views. */
export const posterAlt = {
  areobot: "A terracotta Mars globe on a brass stand across the bridge from the island.",
  innovation: "Three ivory cards fan out over the green felt table on the game terrace.",
  mcpfs: "A switchboard with looping patch cables beside the Leastward arch.",
  sketch: "Pencil-sketched floating island in a quiet twilight sky, ready to grow from blueprint to living garden.",
  "mcq-scan": "Luminous cyan architectural blueprint of the AI Operations Hub on the floating island.",
  leastward: "Leastward’s stone arch with three gold seals, each smaller than the last.",
  whisperbook: "Reading Pavilion on the floating island with warm lamplight, open book roof, and emerging green foliage.",
  wattch: "Energy Observatory on the floating island beside the cascading waterfall, live energy recorder, and lush trees.",
  about: "Central terraced tower on the floating island rising through four levels from ground arch to vine-covered rooftop.",
  bloom: "The floating island in full serene bloom with lush green foliage, cascading waterfall, glowing lanterns, and front postbox terrace.",
} as const;
