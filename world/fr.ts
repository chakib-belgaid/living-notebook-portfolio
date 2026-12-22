// The French of everything written inside <French>: the valley, the panels,
// the diagrams, the toys and the page frame. The case studies themselves are
// in work/*/fr.mdx, and words that appear while you play are in the scripts,
// next to the English, through say.ts.
const words: Record<string, string> = {
  /* the frame */
  "Skip to the text": "Aller au texte", Main: "Principal", "The valley": "La vallée",
  "Applied AI and product engineer, Ph.D.": "Ingénieur IA appliquée et produit, Ph.D.",
  "My part": "Ma part", "Where it stands": "Où ça en est", "Last updated in": "Mis à jour en", "Next case study:": "Étude suivante :", "Back to the valley": "Retour à la vallée",

  /* the valley */
  "A winding river valley with seven small towns, in watercolor and ink. Each town wakes as you come near.": "Une vallée, une rivière sinueuse et sept petits villages, à l’aquarelle et à l’encre. Chaque village s’éveille à votre approche.",
  "About this town": "À propos de ce lieu", Places: "Lieux",
  "The observatory": "L’observatoire", "The town of books": "La ville des livres", "The reading garden": "Le jardin de lecture", "The three gates": "Les trois portes", "The red quarter": "Le quartier rouge", "The pop-up valley": "La vallée pop-up", "The greenhouse": "La serre",
  "pyRAPL and pyJoules": "pyRAPL et pyJoules", "Phone experiments": "Essais sur téléphone", "Innovation engine": "Moteur d’Innovation", "Loose pages": "Feuilles volantes", "Write to me": "M’écrire", Writing: "Écrits",
  "Your painting so far": "Votre tableau jusqu’ici",
  "You painted the whole valley.": "Vous avez peint toute la vallée.", "Seven towns, all awake. Tell me which one you liked.": "Sept villages, tous éveillés. Dites-moi lequel vous a plu.", "Back to the river": "Retour à la rivière",
  "Estimated carbon cost of this visit": "Coût carbone estimé de cette visite", "An estimate of what this visit has emitted so far.": "Une estimation de ce que cette visite a émis jusqu’ici.",
  "Computed with co2.js and assumed device power. It is not a hardware measurement.": "Calculé avec co2.js et une puissance d’appareil supposée. Ce n’est pas une mesure matérielle.",
  "I build things because I get curious.": "Je construis des choses par curiosité.",
  "A novel I wanted to hear on a walk became an Android app. A board game became a reinforcement learning experiment. A question about electricity became my Ph.D.": "Un roman que je voulais écouter en marchant est devenu une application Android. Un jeu de société est devenu une expérience d’apprentissage par renforcement. Une question sur l’électricité est devenue ma thèse.",
  "Scroll to paddle. Wake all seven towns to finish the painting.": "Faites défiler pour pagayer. Éveillez les sept villages pour finir le tableau.",
  Hide: "Masquer", "Read more": "En savoir plus", "Case study": "Étude de cas", "Case study: MCQ Scan": "Étude de cas : MCQ Scan", Source: "Code source", Website: "Site web",
  Fly: "Voler", freely: "librement", Weather: "Météo", "Looking outside…": "Un œil dehors…", "As it is outside": "Comme dehors", Clear: "Ciel dégagé", Overcast: "Ciel couvert", Rain: "Pluie", Snow: "Neige", Fog: "Brouillard", Storm: "Orage",
  Time: "Heure", "Days pass": "Les jours défilent", "Your time": "Votre heure", Day: "Jour", Evening: "Soir", Night: "Nuit",
  Play: "Jouer la", music: "musique", Pause: "Figer le", motion: "mouvement",
  "Press and hold where you want to go": "Gardez appuyé là où vous voulez aller", ", or use the arrow keys": ", ou utilisez les flèches du clavier",

  /* Wattch */
  "What does software cost to run?": "Que coûte un logiciel quand il tourne ?",
  "Diagram. Hardware energy counters are read by one privileged daemon. Your code, tests and profiler ask it through a socket, without root.": "Schéma. Un seul démon privilégié lit les compteurs d’énergie du matériel. Votre code, vos tests et votre profileur l’interrogent par une socket, sans droits root.",
  Energy: "Compteurs", counters: "d’énergie", daemon: "démon", privileged: "privilégié", "Your code": "Votre code", "Your tests": "Vos tests", Profiler: "Profileur",
  "Only one small process touches the hardware. Everyone else asks.": "Un seul petit processus touche au matériel. Les autres demandent.",
  "Also here: pyRAPL and pyJoules": "Ici aussi : pyRAPL et pyJoules",
  "One small daemon holds the privilege to read the hardware’s energy counters. Your code, tests and profiler never run as root, and every raw trace can be replayed.": "Un petit démon détient seul le droit de lire les compteurs d’énergie du matériel. Votre code, vos tests et votre profileur ne tournent jamais en root, et chaque trace brute peut être rejouée.",
  "Still missing:": "Il manque encore :", "a reproducible overhead benchmark against a native reader. The Rust code was written with AI assistance.": "une mesure reproductible du surcoût face à un lecteur natif. Le code Rust a été écrit avec l’aide de l’IA.",
  "Follow the river to Leastward": "Suivre la rivière jusqu’à Leastward", "Wattch gives one process the privilege it needs and no more. What if an AI agent worked that way?": "Wattch donne à un processus le privilège dont il a besoin, et rien de plus. Et si un agent IA fonctionnait ainsi ?",
  "The question that became my Ph.D.": "La question qui est devenue ma thèse.",
  "I designed both Python libraries and developed them with my research team at Inria, to measure the energy a piece of code uses.": "J’ai conçu ces deux bibliothèques Python et les ai développées avec mon équipe de recherche à l’Inria, pour mesurer l’énergie consommée par un bout de code.",
  "independent studies ran experiments with them, including papers in Nature Communications and Scientific Reports.": "études indépendantes ont mené des expériences avec elles, dont des articles dans Nature Communications et Scientific Reports.",
  "The studies": "Les études", "Next door, Wattch": "À côté, Wattch", "Reading those counters needs special rights. The next tool puts them in one small place.": "Lire ces compteurs demande des droits particuliers. L’outil suivant les réunit en un seul petit endroit.",

  /* Whisperbook */
  "Can a phone read me a novel without uploading it?": "Un téléphone peut-il me lire un roman sans l’envoyer ailleurs ?",
  "Diagram. Rules and a small model look at each line of a novel. If they are sure who speaks, the line gets that character’s voice. If not, it stays unknown.": "Schéma. Des règles puis un petit modèle examinent chaque réplique d’un roman. S’ils sont sûrs de qui parle, la réplique prend la voix du personnage. Sinon, elle reste inconnue.",
  "A line of": "Une réplique", "the novel": "du roman", "Rules,": "Des règles,", "then a small": "puis un petit", model: "modèle", sure: "sûr", "not sure": "pas sûr", "Elizabeth’s": "La voix", voice: "d’Elizabeth", Unknown: "Inconnu",
  "A wrong voice spoils a book, so an unsure model stays silent.": "Une mauvaise voix gâche un livre, alors un modèle qui doute se tait.",
  "Also here: phone experiments": "Ici aussi : essais sur téléphone",
  "It turns your own books into multi-voice audiobooks on an Android phone, with no account and no upload. When its speaker model is unsure who is talking, it says nothing.": "Il transforme vos propres livres en livres audio à plusieurs voix, sur un téléphone Android, sans compte ni envoi. Quand son modèle ne sait pas qui parle, il ne dit rien.",
  "precision naming speakers in": "de précision pour nommer qui parle dans", "Pride and Prejudice": "Orgueil et Préjugés", ", at 31.7% recall. Rules alone reach 14.6%.": ", sur 31,7 % des répliques. Les règles seules en couvrent 14,6 %.",
  "Speaker model": "Modèle de locuteurs", "Next door, phone experiments": "À côté, les essais sur téléphone", "Getting there meant trying things that didn’t work.": "Pour en arriver là, il a fallu essayer des choses qui n’ont pas marché.",
  "What didn’t work, and what barely did.": "Ce qui n’a pas marché, et ce qui a marché de justesse.",
  "Speculative decoding on Apple Silicon came out 28.3% slower in my protocol. I published it anyway.": "Le décodage spéculatif sur Apple Silicon s’est révélé 28,3 % plus lent dans mon protocole. Je l’ai publié quand même.",
  "Pocket TTS on a OnePlus 6T speaks at about the speed of real time, on two CPU threads. One run per setting, so not an average.": "Pocket TTS sur un OnePlus 6T parle à peu près en temps réel, sur deux threads CPU. Un seul essai par réglage, donc pas une moyenne.",
  "Decoding experiment": "Essai de décodage", "Speech benchmark": "Mesures de synthèse vocale",

  /* BP Log */
  "Can a photo save some typing?": "Une photo peut-elle éviter de tout recopier ?",
  "Diagram. A photo of the monitor goes through digit finding and a 54 kilobyte network. You check the reading, then it is saved.": "Schéma. Une photo du tensiomètre passe par la recherche des chiffres puis par un réseau de 54 kilo-octets. Vous vérifiez la mesure, puis elle est enregistrée.",
  photo: "photo", "Find the": "Lire les", digits: "chiffres", "54 KB": "Réseau", network: "54 Ko", You: "Vous", "check it": "vérifiez", "then saved": "puis gardé",
  "All of it happens on the phone, offline.": "Tout se passe sur le téléphone, hors ligne.",
  "It reads a blood-pressure monitor from a photo, offline, with a 54 KB network and no ML library. You check the values before they are saved.": "Il lit un tensiomètre à partir d’une photo, hors ligne, avec un réseau de 54 Ko et sans bibliothèque d’apprentissage automatique. Vous vérifiez les valeurs avant de les enregistrer.",
  "of 55 photos of one monitor read in full, up from 40%.": "des 55 photos d’un même tensiomètre lues en entier, contre 40 % au départ.",
  "Keep in mind:": "À garder en tête :", "those photos also guided the work, so they aren’t an independent test.": "ces photos ont aussi guidé le travail, ce n’est donc pas un test indépendant.",
  "Code and evaluation": "Code et évaluation", "Follow the river to Areobot": "Suivre la rivière jusqu’à Areobot", "The same instinct put a game opponent inside the game’s own server: about 6 MiB, no GPU.": "Le même réflexe a placé un adversaire dans le serveur même du jeu : environ 6 Mio, sans GPU.",

  /* Leastward */
  "Who decides what an agent may do?": "Qui décide de ce qu’un agent peut faire ?",
  "Diagram. You hold three rights. You pass two to an agent, which passes one to a helper. The server checks the token before the tool runs.": "Schéma. Vous avez trois droits. Vous en passez deux à un agent, qui en passe un à son aide. Le serveur vérifie le jeton avant que l’outil ne s’exécute.",
  "You: read, write, send": "Vous : lire, écrire, envoyer", "Agent: read, write": "Agent : lire, écrire", "Helper: read": "Aide : lire", "The server": "Le serveur", checks: "vérifie", Tool: "Outil", "rights only": "des droits", "get smaller": "qui rétrécissent",
  "Each hand-over can drop rights. None can add any.": "Chaque passage peut retirer des droits. Aucun ne peut en ajouter.",
  "An agent carries a signed token. It can pass on fewer rights than it holds, never more, and the server checks before the tool runs. That is why each gate here is narrower than the last.": "Un agent porte un jeton signé. Il peut transmettre moins de droits qu’il n’en a, jamais plus, et le serveur vérifie avant que l’outil ne s’exécute. C’est pour cela que chaque porte est ici plus étroite que la précédente.",
  "I started it at MCQ Scan as AgentDiet. I designed the authorization model, built the demo and wrote the proposal.": "Je l’ai commencé chez MCQ Scan sous le nom d’AgentDiet. J’ai conçu le modèle d’autorisation, réalisé le démonstrateur et rédigé la proposition.",
  "Hyper Open X grant, funded by France 2030.": "Subvention Hyper Open X, financée par France 2030.",
  "Back up the river to Whisperbook": "Remonter la rivière jusqu’à Whisperbook", "These agents can’t overstep. Whisperbook’s model does something harder: it admits it doesn’t know.": "Ces agents ne peuvent pas dépasser leurs droits. Le modèle de Whisperbook fait plus difficile : il admet qu’il ne sait pas.",

  /* Innovation, wings, shapes, Areobot */
  "Can a card game be replayed move by move?": "Peut-on rejouer une partie de cartes coup par coup ?",
  "The kernel knows no game, the rules arrive as plugins, and the same seed always gives the same match. Each seat sees its own version of a turn: you see the card you drew, I only see that you drew one.": "Le noyau ne connaît aucun jeu, les règles arrivent en plugins, et la même graine donne toujours la même partie. Chaque place voit sa version du tour : vous voyez la carte que vous avez piochée, je vois seulement que vous en avez pioché une.",
  Engine: "Moteur", "Web table": "Table web",
  "What if the constraint were the game?": "Et si la contrainte était le jeu ?",
  "Diagram. One red sheet of paper can become a canoe, wings or stairs, but only one of them at a time.": "Schéma. Une feuille de papier rouge peut devenir un canoë, des ailes ou un escalier, mais une seule forme à la fois.",
  "one sheet": "une feuille", canoe: "canoë", "wings, for now": "ailes, pour l’heure", stairs: "escalier", "A new shape costs you the one you had.": "Une nouvelle forme vous coûte celle que vous aviez.",
  "Also here: Borrowed Shapes": "Ici aussi : Borrowed Shapes",
  "A 3D pop-up book you play. You have one red sheet to get a paper fox home, and a new shape costs you the old one. The sheet you are traveling on came from there.": "Un livre pop-up en 3D auquel on joue. Vous avez une feuille rouge pour ramener un renard de papier chez lui, et chaque nouvelle forme vous coûte l’ancienne. La feuille sur laquelle vous voyagez vient de là.",
  "Play it": "Y jouer", "Back up the river to Wattch": "Remonter la rivière jusqu’à Wattch", "In the game, every fold spends the last one. Software spends something too. You just can’t see it.": "Dans le jeu, chaque pli dépense le précédent. Un logiciel dépense aussi quelque chose. Simplement, on ne le voit pas.",
  "A shadow, a spark and a dark lighthouse.": "Une ombre, une étincelle et un phare éteint.", "The shadow takes the form of whatever the spark lights up. Each form is good at one thing and bad at another.": "L’ombre prend la forme de ce que l’étincelle éclaire. Chaque forme est douée pour une chose et mauvaise pour une autre.",
  "Can a board game teach a machine patience?": "Un jeu de société peut-il apprendre la patience à une machine ?",
  "Diagram. The game rules and the Areobot model, about 6 mebibytes, live inside the same game server. No GPU and no outside API are used.": "Schéma. Les règles du jeu et le modèle Areobot, environ 6 mébioctets, vivent dans le même serveur de jeu. Ni GPU ni API externe.",
  "The game’s own server": "Le serveur du jeu", Game: "Règles", rules: "du jeu", "~6 MiB": "~6 Mio", "a turn, and a move back": "un tour, puis un coup joué", "no GPU": "sans GPU", "no outside API": "ni API externe",
  "The opponent sits where the game already runs.": "L’adversaire s’installe là où le jeu tourne déjà.", "Also here: Innovation engine": "Ici aussi : le moteur d’Innovation",
  "A Terraforming Mars opponent trained over 11,200 games. It runs inside the game’s own server, with no GPU and no outside API.": "Un adversaire pour Terraforming Mars, entraîné sur 11 200 parties. Il tourne dans le serveur même du jeu, sans GPU ni API externe.",
  "Play against it": "Jouer contre lui", "Model weights": "Poids du modèle",

  /* the greenhouse */
  "What I write down, and smaller things that grew here.": "Ce que je note, et de plus petites choses qui ont poussé ici.",
  "Per-server filters for mcpfs": "Des filtres par serveur pour mcpfs", ", a proposal to OpenAI’s tool": ", une proposition pour l’outil d’OpenAI", ", a different sound for each kind of app": ", un son différent pour chaque type d’application", ", backgrounds from symmetry": ", des fonds nés de la symétrie",
  "All the writing": "Tous les écrits (en anglais)",
  "Have a strange constraint? Send it over.": "Une contrainte étrange ? Envoyez-la-moi.", "Also here: loose pages": "Ici aussi : feuilles volantes", "I like problems where the obvious answer is too big, too costly or not allowed.": "J’aime les problèmes où la réponse évidente est trop grosse, trop chère ou interdite.",

  /* case studies: naming who speaks */
  "Try it: Mr. or Mrs. Bennet?": "À vous : M. ou Mme Bennet ?", "Six lines from the first chapter of": "Six répliques du premier chapitre d’", ", without their “he said”. Name the speaker, or leave the line unknown.": ", sans leur « dit-il ». Nommez qui parle, ou laissez la réplique inconnue.",
  "“You want to tell me, and I have no objection to hearing it.”": "« Vous voulez me le dire, et je n’ai rien contre l’idée de l’entendre. »", "“What is his name?”": "« Comment s’appelle-t-il ? »", "“Is he married or single?”": "« Est-il marié ou célibataire ? »", "“What a fine thing for our girls!”": "« Quelle belle affaire pour nos filles ! »", "“How so? how can it affect them?”": "« Comment cela ? En quoi cela les concerne-t-il ? »", "“You have no compassion on my poor nerves.”": "« Vous n’avez aucune pitié pour mes pauvres nerfs. »",
  "Mr. Bennet": "M. Bennet", "Mrs. Bennet": "Mme Bennet", "Check my answers": "Vérifier mes réponses", "Hear it in two voices": "L’écouter à deux voix",
  "A browser illustration using your device’s voices. It is not the Android app’s narration engine.": "Une illustration dans le navigateur, avec les voix de votre appareil. Ce n’est pas le moteur de narration de l’application Android.",
  "Now playing": "Lecture", "Read along": "Lecture suivie", "Voice cast": "Distribution", Library: "Bibliothèque", Close: "Fermer",
  "The now playing screen: offline, chapter 7, with the speaker, the current line, and a voice for each of three characters.": "L’écran de lecture : hors ligne, chapitre 7, avec qui parle, la réplique en cours et une voix pour chacun des trois personnages.",
  "The read along screen: each passage carries its speaker’s name and a button to correct it.": "L’écran de lecture suivie : chaque passage porte le nom de qui parle et un bouton pour le corriger.",
  "The voice cast screen: the book’s language, and a voice assigned to each character that you can change.": "L’écran de distribution : la langue du livre, et pour chaque personnage une voix que vous pouvez changer.",
  "The library screen, offline, with a book to continue and more stories below.": "L’écran de la bibliothèque, hors ligne, avec un livre à reprendre et d’autres histoires en dessous.",
  "Captured from the Android prototype, with a made-up book. Tap one to enlarge it.": "Captures du prototype Android, en anglais, avec un livre inventé. Touchez-en une pour l’agrandir.",

  /* case studies: adding up counters */
  "Try it: how much energy was that?": "À vous : combien d’énergie ?", "Three counters watch one chip while your code runs. Pick the ones to add up.": "Trois compteurs surveillent une puce pendant que votre code tourne. Choisissez ceux à additionner.", "Your code runs for": "Votre code tourne pendant", "How long your code runs, in milliseconds": "Durée d’exécution de votre code, en millisecondes",
  "Whole package": "Puce entière", Cores: "Cœurs", Memory: "Mémoire", "Invented readings from Wattch’s test daemon. They check the arithmetic and don’t measure a real machine.": "Relevés inventés, tirés du démon de test de Wattch. Ils vérifient le calcul et ne mesurent aucune vraie machine.",

  /* case studies: handing a token down */
  "Try it: hand the token down": "À vous : transmettez le jeton", "Take rights away at any step, then let the helper use a tool.": "Retirez des droits à n’importe quelle étape, puis laissez l’aide utiliser un outil.", "Your agent": "Votre agent", "Its helper": "Son aide", read: "lire", write: "écrire", send: "envoyer", "The helper tries to": "L’aide essaie de", "A drawing of the idea in your browser. The real check verifies a signature on the server.": "Un dessin de l’idée dans votre navigateur. La vraie vérification contrôle une signature sur le serveur.",
  "Before, five steps run one after the other. After, three of them run side by side, one of those comes from a cache, and the whole ends sooner.": "Avant, cinq étapes s’enchaînent une par une. Après, trois d’entre elles tournent côte à côte, l’une vient d’un cache, et l’ensemble finit plus tôt.", Before: "Avant", After: "Après", cache: "cache", "done sooner": "fini plus tôt",
};
/** Names and words that are the same in both languages. */
const same = new Set(["Chakib Belgaid", "Wattch", "Whisperbook", "BP Log", "Leastward", "Areobot", "Borrowed Wings", "Borrowed Shapes", "Earcons", "Fractal Brushes", "pyRAPL", "pyJoules", "LinkedIn", "GitHub", "Hugging Face", "Documentation", "Contact", "CV", "chakib.belgaid@gmail.com"]);

/** Spaces that must not break a line: before ? ! : ; % and inside « ». */
const tight = (s: string) => s.replace(/ (?=[?!:;%»])/g, "\u00a0").replace(/« /g, "«\u00a0").replace(/(\d) (?=\d{3})/g, "$1\u202f");
export function french(html: string) {
  const missing = new Set<string>();
  const put = (text: string) => {
    const clean = text.replace(/\s+/g, " ").trim();
    if (!clean || same.has(clean)) return text;
    // A bare figure only changes its comma and its spaces.
    if (/^[\d.,\s%°gCO₂emsJ]*$/.test(clean) || !/\p{L}/u.test(clean)) return tight(text.replace(/(\d)\.(\d)/g, "$1,$2").replace(/(\d)%/g, "$1 %"));
    const to = words[clean];
    if (to === undefined) { missing.add(clean); return text; }
    return tight(text.match(/^\s*/)![0] + to + (to.endsWith("’") ? "" : text.match(/\s*$/)![0]));
  };
  // Scripts, styles and anything marked lang="en" stay as they are.
  const out = html.split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<(\w+)[^>]*\slang="en"[^>]*>[\s\S]*?<\/\2>)/).filter((_, i) => i % 3 !== 2).map((part, i) => i % 2 ? part : part
    .replace(/(^|>)([^<>]+)(?=<|$)/g, (_, open: string, text: string) => open + put(text))
    .replace(/((?:aria-label|title|alt)=")([^"]+)"/g, (_, open: string, text: string) => `${open}${put(text)}"`)
    .replace(/href="\/(?=["#]|work\/)/g, 'href="/fr/').replace(/(product-engineer-)en\.pdf/g, "$1fr.pdf")).join("");
  if (missing.size) throw new Error(`Without a French translation in world/fr.ts:\n  ${[...missing].join("\n  ")}`);
  return out;
}
