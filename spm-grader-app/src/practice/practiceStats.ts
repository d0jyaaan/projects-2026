/** Per-subject practice numbers for Home. They come from the saved
 * progress and attempt log alone, so no question bank has to be loaded. */
import { ChartPoint, TimeRange, RANGE_DAYS } from "../utils/historyStats";
import { Attempt, QProgress } from "./skill";
import { SubjectId, subjectOf } from "./subjects";

export interface SubjectSummary {
  answered: number;
  attempts: number;
  /** 0-100, or null before the first answer. */
  accuracy: number | null;
  printed: number;
}

export function subjectSummary(progress: Record<string, QProgress>, subject: SubjectId): SubjectSummary {
  let answered = 0;
  let attempts = 0;
  let correct = 0;
  let printed = 0;
  for (const [id, p] of Object.entries(progress)) {
    if (subjectOf(id) !== subject) continue;
    if (p.attempts) answered += 1;
    if (p.done) printed += 1;
    attempts += p.attempts;
    correct += p.correct;
  }
  return { answered, attempts, accuracy: attempts ? Math.round((100 * correct) / attempts) : null, printed };
}

export function subjectLog(log: Attempt[], subject: SubjectId): Attempt[] {
  return log.filter((a) => subjectOf(a.id) === subject);
}

/** One point per day practised: the share of that day's answers that were right. */
export function dailyAccuracy(log: Attempt[], range: TimeRange, detail: (right: number, n: number) => string): ChartPoint[] {
  const days = RANGE_DAYS[range];
  const cutoff = days == null ? 0 : Date.now() - days * 24 * 60 * 60 * 1000;
  const byDay = new Map<number, { n: number; right: number }>();
  for (const a of log) {
    if (a.at < cutoff) continue;
    const day = new Date(a.at).setHours(0, 0, 0, 0);
    const d = byDay.get(day) ?? { n: 0, right: 0 };
    d.n += 1;
    if (a.correct) d.right += 1;
    byDay.set(day, d);
  }
  return [...byDay.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([day, d]) => ({ date: new Date(day), percent: (100 * d.right) / d.n, detail: detail(d.right, d.n) }));
}

export interface ChapterScore {
  topic: string;
  n: number;
  percent: number;
}

/** Chapters answered so far, weakest first. */
export function chapterScores(log: Attempt[]): ChapterScore[] {
  const by = new Map<string, { n: number; right: number }>();
  for (const a of log) {
    const d = by.get(a.topic) ?? { n: 0, right: 0 };
    d.n += 1;
    if (a.correct) d.right += 1;
    by.set(a.topic, d);
  }
  return [...by.entries()]
    .map(([topic, d]) => ({ topic, n: d.n, percent: Math.round((100 * d.right) / d.n) }))
    .sort((a, b) => a.percent - b.percent || b.n - a.n);
}
