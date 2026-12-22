import { openBook } from "./book";
import { ready } from "./paper";

const ids = ["cover", "energy", "local", "agents", "play", "contact"];
const $ = <E extends HTMLElement>(s: string) => document.querySelector<E>(s)!;
const canvas = $<HTMLCanvasElement>("#stage"), prev = $<HTMLButtonElement>("#prev"), next = $<HTMLButtonElement>("#next"), pause = $<HTMLButtonElement>("#still");
let still = matchMedia("(prefers-reduced-motion: reduce)").matches;
let book: ReturnType<typeof openBook> | undefined;

const here = () => Math.max(0, ids.indexOf(location.hash.slice(1)));
/** Puts keyboard and screen-reader focus on the open page's heading. */
function read() {
  const h = $(`#${ids[here()]} :is(h1, h2)`);
  h.tabIndex = -1;
  h.focus({ preventScroll: true });
}
function show(focus: boolean) {
  const n = here();
  ids.forEach((id, i) => $("#" + id).classList.toggle("here", i === n));
  document.querySelectorAll("nav a").forEach((a) => {
    if (a.getAttribute("href") === "#" + ids[n]) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  prev.disabled = n === 0;
  next.textContent = n === 0 ? "Open" : n === ids.length - 1 ? "Close" : "Next";
  scrollTo({ top: 0, behavior: "instant" });
  if (focus) read();
  book?.go(n - 1);
}
const turn = (d: number) => { location.hash = ids[(here() + d + ids.length) % ids.length]; };
const label = () => { pause.textContent = still ? "Play motion" : "Pause motion"; pause.setAttribute("aria-pressed", String(still)); };

async function start() {
  // The pages are printed on canvases, so the typeface has to be in first.
  await Promise.all([ready, document.fonts.load("500 40px Newsreader"), document.fonts.load("italic 40px Newsreader")]).catch(() => {});
  document.documentElement.classList.add("live");
  try { book = openBook(canvas, { still }); }
  catch (error) {
    // No WebGL: leave the whole text readable in one column.
    console.warn("The book could not be drawn", error);
    document.documentElement.classList.remove("live");
    return;
  }
  Object.assign(window, { book });
  label();
  show(false);
  addEventListener("hashchange", () => show(true));
  // The hash names the open page, so the skip link must not replace it.
  $(".skip").addEventListener("click", (e) => { e.preventDefault(); read(); $(".here :is(h1, h2)").scrollIntoView({ block: "nearest" }); });
  prev.onclick = () => turn(-1);
  next.onclick = () => turn(1);
  pause.onclick = () => { still = !still; book!.setStill(still); label(); };
  addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key === "ArrowRight" && here() < ids.length - 1) turn(1);
    if (e.key === "ArrowLeft" && here() > 0) turn(-1);
  });
  let x = 0, y = 0;
  canvas.addEventListener("touchstart", (e) => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
  canvas.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (dx < 0 && here() < ids.length - 1) turn(1);
    if (dx > 0 && here() > 0) turn(-1);
  }, { passive: true });
}
start();
