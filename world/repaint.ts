// Runs the paint into a town picture. `when` holds, for each spot, how late
// the roots reached it when the town was painted in the valley.
const town = document.querySelector<HTMLElement>(".town"), SECONDS = 7.5;
async function run(box: HTMLElement) {
  const paint = box.querySelector<HTMLImageElement>(".paint")!, when = new Image(); when.src = box.dataset.when!;
  await Promise.all([paint.decode(), when.decode(), box.querySelector<HTMLImageElement>(".sketch")!.decode()]);
  const sheet = document.createElement("canvas"), mask = document.createElement("canvas"), w = (mask.width = when.naturalWidth), h = (mask.height = when.naturalHeight);
  sheet.width = paint.naturalWidth; sheet.height = paint.naturalHeight; sheet.setAttribute("aria-hidden", "true");
  const on = sheet.getContext("2d")!, wet = mask.getContext("2d", { willReadFrequently: true })!;
  wet.drawImage(when, 0, 0);
  const image = wet.getImageData(0, 0, w, h), late = new Uint8Array(w * h);
  for (let i = 0; i < late.length; i++) late[i] = image.data[i * 4];
  box.append(sheet);
  let from = 0;
  function draw(now: number) {
    from ||= now; const u = (now - from) / 1000 / SECONDS, t = (0.3 * u + 0.7 * u * u) * 275; // slowly at first, like in the valley
    if (t >= 275) { box.classList.add("done"); sheet.remove(); return; }
    // The front is soft where the paper is still wet.
    for (let i = 0; i < late.length; i++) image.data[i * 4 + 3] = Math.max(0, Math.min(255, (t - late[i]) * 16));
    wet.putImageData(image, 0, 0);
    on.globalCompositeOperation = "copy"; on.imageSmoothingQuality = "high"; on.drawImage(mask, 0, 0, sheet.width, sheet.height);
    on.globalCompositeOperation = "source-in"; on.drawImage(paint, 0, 0, sheet.width, sheet.height);
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}
if (town) { const done = () => town.classList.add("done"); if (matchMedia("(prefers-reduced-motion: reduce)").matches) done(); else run(town).catch(done); }
