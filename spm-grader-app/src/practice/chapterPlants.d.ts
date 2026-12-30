import { SubjectId } from "./subjects";

export interface ChapterPlant {
  /** The plant above the pot, as SVG. */
  b: (growth: number, seconds: number) => string;
  col: string;
}

/** By subject, then chapter id. */
export const PLANTS: Record<SubjectId, Record<string, ChapterPlant>>;
export const POTS: Record<SubjectId, string>;
/** `squash` (1 to 0) is the hop as a level starts, `burst` (0 to 1) the
 * petals thrown at the end. */
export function drawPlant(plant: ChapterPlant, pot: string, growth: number, seconds?: number, squash?: number, burst?: number): string;
