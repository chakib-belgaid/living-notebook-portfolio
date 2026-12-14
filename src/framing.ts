/* How the camera fits the floating island in its frame, kept out of scene.ts
   so stills can be captured with the same fit. */

/** The world units the island's frame spans, top to bottom, for a frame of
    `aspect` (its width over its height) in a host `width` CSS pixels wide.
    Generous enough to show the sculpted rock keel and floating shards cleanly. */
export function gardenSpan(aspect: number, width: number) {
  const slot = width <= 760 && aspect >= 0.75;
  return slot
    ? Math.max(13.8, 15.6 / aspect)
    : aspect < 0.9
      ? 17.6 / aspect
      : 16.8;
}
