// The words that appear while you play, in the language of the page.
export const fr = document.documentElement.lang === "fr";
export const say = (english: string, french: string) => (fr ? french : english);
/** 1.5 or 1,5. */
export const number = (n: number, digits = 0) => (fr ? n.toFixed(digits).replace(".", ",") : n.toFixed(digits));
/** The carbon and weather modules speak English. These are their words. */
const skies: Record<string, string> = { Clear: "ciel dégagé", "Mostly clear": "plutôt dégagé", "A few clouds": "quelques nuages", "Partly cloudy": "nuages épars", Overcast: "ciel couvert", Fog: "brouillard", Drizzle: "bruine", "Light rain": "pluie légère", Rain: "pluie", "Heavy rain": "forte pluie", "Freezing rain": "pluie verglaçante", "Light snow": "neige légère", Snow: "neige", "Heavy snow": "forte neige", "Snow grains": "neige en grains", Thunderstorm: "orage" };
export const sky = (label: string) => (fr ? skies[label] ?? label : label.toLowerCase());
const parts: [RegExp, string][] = [[/(\d)\.(\d)/g, "$1,$2"], [/^Under/, "Moins de"], [/^Unavailable$/, "Non disponible"], [/ MB reported/, " Mo reçus"], [/ cached resources/, " ressources en cache"], [/ sizes unknown/, " tailles inconnues"], [/GPU time not exposed by this browser/, "temps GPU non fourni par ce navigateur"], [/^Transfer timing is unavailable in this browser/, "Ce navigateur ne donne pas la durée des transferts"], [/^Rendering is off in this browser/, "Le dessin est désactivé dans ce navigateur"]];
export const figure = (s: string) => (fr ? parts.reduce((t, [from, to]) => t.replace(from, to), s) : s);
