// The French of everything written inside <French>: the valley, the panels,
// the diagrams, the toys and the page frame. The case studies themselves are
// in work/*/fr.mdx, projects bring their own in projects/*.yaml, and words that appear while you play are in the scripts,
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
  "Also here:": "Ici aussi :", "Loose pages": "Feuilles volantes", "Write to me": "M’écrire", Writing: "Écrits",
  "Your painting so far": "Votre tableau jusqu’ici",
  "You painted the whole valley.": "Vous avez peint toute la vallée.", "Seven towns, all awake. Tell me which one you liked.": "Sept villages, tous éveillés. Dites-moi lequel vous a plu.", "Back to the river": "Retour à la rivière",
  "Estimated carbon cost of this visit": "Coût carbone estimé de cette visite", "An estimate of what this visit has emitted so far.": "Une estimation de ce que cette visite a émis jusqu’ici.",
  "Computed with co2.js and assumed device power. It is not a hardware measurement.": "Calculé avec co2.js et une puissance d’appareil supposée. Ce n’est pas une mesure matérielle.",
  "I build things because I get curious.": "Je construis des choses par curiosité.",
  "A novel I wanted to hear on a walk became an Android app. A board game became a reinforcement learning experiment. A question about electricity became my Ph.D.": "Un roman que je voulais écouter en marchant est devenu une application Android. Un jeu de société est devenu une expérience d’apprentissage par renforcement. Une question sur l’électricité est devenue ma thèse.",
  "The valley is being drawn. Scroll down to read meanwhile.": "La vallée se dessine. Faites défiler pour lire en attendant.", "Scroll down to read about the projects.": "Faites défiler pour découvrir les projets.", "The valley is ready. Come in": "La vallée est prête. Entrez",
  "Scroll to paddle.": "Faites défiler pour pagayer.", "Tap Start to paddle.": "Touchez Départ pour pagayer.", "Wake all seven towns to finish the painting.": "Éveillez les sept villages pour finir le tableau.",
  Hide: "Masquer", "Read more": "En savoir plus", "Case study": "Étude de cas", Source: "Code source", Website: "Site web",
  Fly: "Voler", freely: "librement", "Make the valley yours": "La vallée à votre goût", "Looking outside…": "Un œil dehors…",
  "Play with the sky": "Jouer avec le ciel", "Time of day": "Heure du jour", Time: "Heure", "Days pass": "Les jours défilent", "My clock": "Mon heure",
  Weather: "Météo", Live: "En direct", Clear: "Dégagé", Clouds: "Nuages", Rain: "Pluie", Snow: "Neige", Fog: "Brouillard", Storm: "Orage",
  "Use my exact location": "Utiliser ma position exacte", "Weather by Open-Meteo": "Météo par Open-Meteo",
  "Tend the valley": "Soigner la vallée", "Reset the painting": "Effacer la peinture", Now: "Maintenant",
  Season: "Saison", Spring: "Printemps", Summer: "Été", Autumn: "Automne", Winter: "Hiver", "Seasons pass": "Les saisons défilent",
  "Press and hold where you want to go": "Gardez appuyé là où vous voulez aller", ", or use the arrow keys": ", ou utilisez les flèches du clavier",

  /* Wattch */

  "Diagram. Hardware energy counters are read by one privileged daemon. Your code, tests and profiler ask it through a socket, without root.": "Schéma. Un seul démon privilégié lit les compteurs d’énergie du matériel. Votre code, vos tests et votre profileur l’interrogent par une socket, sans droits root.",
  Energy: "Compteurs", counters: "d’énergie", daemon: "démon", privileged: "privilégié", "Your code": "Votre code", "Your tests": "Vos tests", Profiler: "Profileur",

  "Also here: pyRAPL and pyJoules": "Ici aussi : pyRAPL et pyJoules",

  /* Whisperbook */

  "Diagram. Rules and a small model look at each line of a novel. If they are sure who speaks, the line gets that character’s voice. If not, it stays unknown.": "Schéma. Des règles puis un petit modèle examinent chaque réplique d’un roman. S’ils sont sûrs de qui parle, la réplique prend la voix du personnage. Sinon, elle reste inconnue.",
  "A line of": "Une réplique", "the novel": "du roman", "Rules,": "Des règles,", "then a small": "puis un petit", model: "modèle", sure: "sûr", "not sure": "pas sûr", "Elizabeth’s": "La voix", voice: "d’Elizabeth", Unknown: "Inconnu",


  "Pride and Prejudice": "Orgueil et Préjugés",

  /* BP Log */

  "Diagram. A photo of the monitor goes through digit finding and a 54 kilobyte network. You check the reading, then it is saved.": "Schéma. Une photo du tensiomètre passe par la recherche des chiffres puis par un réseau de 54 kilo-octets. Vous vérifiez la mesure, puis elle est enregistrée.",
  photo: "photo", "Find the": "Lire les", digits: "chiffres", "54 KB": "Réseau", network: "54 Ko", You: "Vous", "check it": "vérifiez", "then saved": "puis gardé",

  /* Leastward */

  "Diagram. You hold three rights. You pass two to an agent, which passes one to a helper. The server checks the token before the tool runs.": "Schéma. Vous avez trois droits. Vous en passez deux à un agent, qui en passe un à son aide. Le serveur vérifie le jeton avant que l’outil ne s’exécute.",
  "You: read, write, send": "Vous : lire, écrire, envoyer", "Agent: read, write": "Agent : lire, écrire", "Helper: read": "Aide : lire", "The server": "Le serveur", checks: "vérifie", Tool: "Outil", "rights only": "des droits", "get smaller": "qui rétrécissent",

  /* Innovation, wings, shapes, Areobot */


  "Diagram. One red sheet of paper can become a canoe, wings or stairs, but only one of them at a time.": "Schéma. Une feuille de papier rouge peut devenir un canoë, des ailes ou un escalier, mais une seule forme à la fois.",
  "one sheet": "une feuille", canoe: "canoë", "wings, for now": "ailes, pour l’heure", stairs: "escalier",
  "Also here: Borrowed Shapes": "Ici aussi : Borrowed Shapes",

  "Play it": "Y jouer",


  "Diagram. The game rules and the Areobot model, about 6 mebibytes, live inside the same game server. No GPU and no outside API are used.": "Schéma. Les règles du jeu et le modèle Areobot, environ 6 mébioctets, vivent dans le même serveur de jeu. Ni GPU ni API externe.",
  "The game’s own server": "Le serveur du jeu", Game: "Règles", rules: "du jeu", "~6 MiB": "~6 Mio", "a turn, and a move back": "un tour, puis un coup joué", "no GPU": "sans GPU", "no outside API": "ni API externe",
  "Also here: Innovation engine": "Ici aussi : le moteur d’Innovation",

  "Model weights": "Poids du modèle",

  /* Circuitmaze */
  "Diagram. Seven levels in a tree. The player starts at level 4. A miss leads to level 2 and a pass to level 6, then on to levels 1, 3, 5 or 7. A very high or very low score crosses between levels 2 and 6.": "Schéma. Sept niveaux dans un arbre. On commence au niveau 4. Un échec mène au niveau 2 et une réussite au niveau 6, puis aux niveaux 1, 3, 5 ou 7. Un score très haut ou très bas fait passer entre les niveaux 2 et 6.",
  "Level 4": "Niveau 4", missed: "raté", passed: "réussi", "by a lot": "de loin",

  /* the greenhouse */
  "What I write down, and smaller things that grew here.": "Ce que je note, et de plus petites choses qui ont poussé ici.",
  "Per-server filters for mcpfs": "Des filtres par serveur pour mcpfs", ", a proposal to OpenAI’s tool": ", une proposition pour l’outil d’OpenAI", ", a different sound for each kind of app": ", un son différent pour chaque type d’application", ", backgrounds from symmetry": ", des fonds nés de la symétrie",
  "Nightjar on macOS": "Nightjar sur macOS", ", my port of an open-source game-streaming app, merged": ", mon portage d’une application open source de streaming de jeux, intégré",
  "More model options in smolagents": "Plus d’options de modèle dans smolagents", ", a small change merged by Hugging Face": ", une petite modification intégrée par Hugging Face",
  "Fair drafts when the deck runs short": "Un draft équitable quand la pioche s’épuise", and: "et", "a card that counted itself": "une carte qui se comptait elle-même", ", two fixes merged into the open-source Terraforming Mars": ", deux corrections intégrées au Terraforming Mars open source",
  ", a paper shadow theater you play": ", un théâtre d’ombres en papier auquel on joue",
  "All the writing": "Tous les écrits (en anglais)",
  "Have a strange constraint? Send it over.": "Une contrainte étrange ? Envoyez-la-moi.", "Also here: loose pages": "Ici aussi : feuilles volantes", "I like problems where the obvious answer is too big, too costly or not allowed.": "J’aime les problèmes où la réponse évidente est trop grosse, trop chère ou interdite.",

  /* the map */
  Map: "Carte", "The whole map": "Toute la carte", "Short on time?": "Peu de temps ?", "See the whole valley on one map": "Toute la vallée tient sur une carte",
  "The whole valley, already painted.": "Toute la vallée, déjà peinte.", "Energy, local AI, agents and games, on one map. Pick a name to read more.": "Énergie, IA locale, agents et jeux, sur une seule carte. Choisissez un nom pour en lire plus.", Email: "E-mail",
  "The whole valley from above, painted in watercolor: seven small towns along a winding blue river.": "Toute la vallée vue d’en haut, à l’aquarelle : sept petits villages le long d’une rivière bleue et sinueuse.",
  "Case studies": "Études de cas", "Also in the valley": "Aussi dans la vallée",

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
const same = new Set(["Chakib Belgaid", "Wattch", "Whisperbook", "BP Log", "Leastward", "Areobot", "Borrowed Wings", "Borrowed Shapes", "Earcons", "Fractal Brushes", "A Flame Has No Shadow", "pyRAPL", "pyJoules", "LinkedIn", "GitHub", "Hugging Face", "Documentation", "Contact", "CV", "chakib.belgaid@gmail.com"]);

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
  const translate = (html: string) => html.split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<(\w+)[^>]*\slang="en"[^>]*>[\s\S]*?<\/\2>)/).filter((_, i) => i % 3 !== 2).map((part, i) => i % 2 ? part : part
    .replace(/(^|>)([^<>]+)(?=<|$)/g, (_, open: string, text: string) => open + put(text))
    .replace(/((?:aria-label|title|alt)=")([^"]+)"/g, (_, open: string, text: string) => `${open}${put(text)}"`)
    .replace(/href="\/(?=["#]|work\/|map\/)/g, 'href="/fr/').replace(/(product-engineer-)en\.pdf/g, "$1fr.pdf")).join("");
  // What a project says in its own file is French already. Only its spaces are set.
  const out = html.split(/<!--fr-->([\s\S]*?)<!--\/fr-->/).map((part, i) => i % 2 ? part.replace(/(^|>)([^<>]+)/g, (_, open: string, text: string) => open + tight(text)) : translate(part)).join("");
  if (missing.size) throw new Error(`Without a French translation in world/fr.ts (or, for a project, in its own file as { en: …, fr: … }):\n  ${[...missing].join("\n  ")}`);
  return out;
}
