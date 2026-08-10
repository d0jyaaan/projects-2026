/** Blends a hex color toward white to get a softer, pastel tone without
 * changing its hue -- e.g. turning a full-saturation accent into a fill
 * color that reads as pastel next to the rest of the palette. `amount` is
 * 0 (unchanged) to 1 (white). */
export function pastelize(hex: string, amount: number): string {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const mix = (channel: number) => Math.round(channel + (255 - channel) * amount);
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
}
