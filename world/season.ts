// The four seasons, and which one it is outside.
export const seasons = ["spring", "summer", "autumn", "winter"] as const;
export type Season = (typeof seasons)[number];

/** By the solstices and equinoxes. South of the equator it is the other way round; near it, always summer. */
export function seasonOn(day: Date, latitude = 48): Season {
  if (Math.abs(latitude) < 23.4) return "summer";
  const d = (day.getMonth() + 1) * 100 + day.getDate(), north = d < 320 || d >= 1221 ? 3 : d < 621 ? 0 : d < 922 ? 1 : 2;
  return seasons[(north + (latitude < 0 ? 2 : 0)) % 4];
}
