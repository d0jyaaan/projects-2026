/** Arranges a question's pictures the way a printed paper does, for both the
 * PDF and the viewer: matching pictures sit two to a row and read
 * A B / C D, and everything is sized so the question fits on one page. */

export interface FigureSize {
  role: "stem" | "options";
  w?: number;
  h?: number;
}

export interface PlacedFigure<T> {
  fig: T;
  /** Printed size in points. */
  width: number;
  height: number;
}

/** The text column of an A4 question, in points. */
export const COLUMN_PT = 484;
/** All of one question's pictures together stay under this height. */
const TOTAL_HEIGHT = 400;
const ROW_GAP = 8;
/** Pictures shrink no further than this to meet that height. */
const MIN_SCALE = 0.45;
/** Scans are about 120 dpi or finer, so small crops aren't blown up. */
const PT_PER_PX = 0.6;

const SINGLE = { stem: { w: 300, h: 190 }, options: { w: 340, h: 280 } };
const PAIR = { w: 205, h: 150 };
/** Two tall pictures side by side: each holds a column of options. */
const TALL_PAIR = { w: 205, h: 290 };

type Sized = FigureSize & { w: number; h: number };
const close = (a: number, b: number) => Math.max(a, b) / Math.min(a, b) <= 1.3;
const tall = (f: Sized) => f.h > f.w * 1.1;
/** Wide strips such as a ray diagram are unreadable at half width. */
const strip = (f: Sized) => f.w / f.h > 3;

function canPair(a: Sized, b: Sized): boolean {
  if (a.role !== b.role || strip(a) || strip(b)) return false;
  return (close(a.w, b.w) && close(a.h, b.h)) || (a.role === "options" && tall(a) && tall(b));
}

/** Rows of one or two pictures, in the order the paper has them. Pass
 * `room` when the page has less height left than usual. */
export function layoutFigures<T extends FigureSize>(figures: T[], room = TOTAL_HEIGHT): PlacedFigure<T>[][] {
  const figs = figures.filter((f): f is T & Sized => !!f.w && !!f.h);
  const rows: (T & Sized)[][] = [];
  // Four pictures, or a diagram and four pictures, are almost always the
  // choices A to D or I to IV, even when the crops differ in size.
  const four = figs.slice(-4);
  const grid = (figs.length === 4 || figs.length === 5) && four.every((f) => f.role === four[0].role && !strip(f));
  const gridStart = grid ? figs.length - 4 : figs.length;
  let i = 0;
  while (i < gridStart) {
    // Pair up within a run of matching pictures.
    let end = i + 1;
    while (end < gridStart && canPair(figs[end - 1], figs[end])) end++;
    for (let j = i; j < end; j += 2) rows.push(figs.slice(j, Math.min(j + 2, end)));
    i = end;
  }
  if (grid) rows.push(four.slice(0, 2), four.slice(2));

  const placed = rows.map((row) =>
    row.map((fig) => {
      const box = row.length === 1 ? SINGLE[fig.role] : row.every(tall) ? TALL_PAIR : PAIR;
      const scale = Math.min(box.w / fig.w, box.h / fig.h, PT_PER_PX);
      return { fig: fig as T, width: fig.w * scale, height: fig.h * scale };
    })
  );
  const total = placed.reduce((sum, row) => sum + Math.max(...row.map((p) => p.height)) + ROW_GAP, 0);
  const shrink = Math.max(MIN_SCALE, Math.min(1, Math.min(room, TOTAL_HEIGHT) / total));
  return placed.map((row) => row.map((p) => ({ ...p, width: p.width * shrink, height: p.height * shrink })));
}
