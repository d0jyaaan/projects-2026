/** The length of an SVG path made of M, L, H, V, Q, C and Z, in either case.
 * Close enough to draw a line part of the way; arcs count as straight. */
export function pathLength(d: string): number {
  let x = 0, y = 0, startX = 0, startY = 0, total = 0;
  const to = (nx: number, ny: number) => {
    total += Math.hypot(nx - x, ny - y);
    x = nx;
    y = ny;
  };
  const SIZE: Record<string, number> = { M: 2, L: 2, T: 2, H: 1, V: 1, Q: 4, C: 6, S: 4, A: 7 };
  for (const [, letter, rest] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const kind = letter.toUpperCase();
    if (kind === "Z") {
      to(startX, startY);
      continue;
    }
    const n = (rest.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number);
    const size = SIZE[kind];
    for (let i = 0; i + size <= n.length; i += size) {
      const dx = letter === kind ? 0 : x;
      const dy = letter === kind ? 0 : y;
      if (kind === "H") to(n[i] + dx, y);
      else if (kind === "V") to(x, n[i] + dy);
      else if (kind === "M" && i === 0) {
        x = startX = n[0] + dx;
        y = startY = n[1] + dy;
      } else if (kind === "Q" || kind === "C") {
        const p = [x, y];
        for (let k = 0; k < size; k += 2) p.push(n[i + k] + dx, n[i + k + 1] + dy);
        for (let s = 1; s <= 12; s++) {
          let q = p;
          while (q.length > 2) q = q.slice(2).map((v, k) => q[k] + (v - q[k]) * (s / 12));
          to(q[0], q[1]);
        }
      } else to(n[i + size - 2] + dx, n[i + size - 1] + dy);
    }
  }
  return total;
}
