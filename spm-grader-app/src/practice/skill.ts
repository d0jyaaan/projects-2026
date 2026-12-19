/** Progress maths: Elo-style topic skill, a light spaced-repetition
 * schedule for missed questions, and the smart-drill picker
 * (about 50% due reviews, 35% weak topics, 15% new). Pure functions, so
 * they can move to the backend unchanged once attempts sync to Supabase. */
import { QuestionMeta as Question, QUESTIONS } from "./bank";

export interface QProgress {
  attempts: number;
  correct: number;
  lastChoice?: string;
  lastCorrect?: boolean;
  lastAt?: number;
  /** Set when the question went out in a downloaded PDF. */
  done?: boolean;
  doneAt?: number;
  bookmarked?: boolean;
  /** Review schedule for questions that were missed. */
  due?: number;
  intervalDays?: number;
}

export interface Attempt {
  id: string;
  topic: string;
  choice: string;
  correct: boolean;
  at: number;
  ms: number;
}

export const START_RATING = 1000;
const K = 32;
const DAY = 24 * 60 * 60 * 1000;

export function questionRating(q: Question): number {
  // difficulty is null until enough attempts exist to estimate it.
  return q.difficulty ?? START_RATING;
}

export function updateSkill(skill: number, q: Question, correct: boolean): number {
  const expected = 1 / (1 + Math.pow(10, (questionRating(q) - skill) / 400));
  return Math.round(skill + K * ((correct ? 1 : 0) - expected));
}

/** Missed: back tomorrow. Right after a miss: the gap grows 2.5x each
 * time, and the question leaves review once the gap passes 3 weeks. */
export function schedule(p: QProgress, correct: boolean, now: number): Pick<QProgress, "due" | "intervalDays"> {
  if (!correct) return { due: now + DAY, intervalDays: 1 };
  if (p.intervalDays == null) return { due: undefined, intervalDays: undefined };
  const next = Math.ceil(p.intervalDays * 2.5);
  if (next > 21) return { due: undefined, intervalDays: undefined };
  return { due: now + next * DAY, intervalDays: next };
}

export interface TopicStat {
  topic: string;
  attempts: number;
  correct: number;
  accuracy: number; // 0..1
  skill: number;
  answered: number; // distinct questions answered
  total: number; // questions in bank
}

export function topicStats(
  progress: Record<string, QProgress>,
  skill: Record<string, number>
): Record<string, TopicStat> {
  const out: Record<string, TopicStat> = {};
  for (const q of QUESTIONS) {
    const s = (out[q.topic] ??= {
      topic: q.topic,
      attempts: 0,
      correct: 0,
      accuracy: 0,
      skill: skill[q.topic] ?? START_RATING,
      answered: 0,
      total: 0,
    });
    s.total += 1;
    const p = progress[q.id];
    if (p && p.attempts > 0) {
      s.attempts += p.attempts;
      s.correct += p.correct;
      s.answered += 1;
    }
  }
  for (const s of Object.values(out)) s.accuracy = s.attempts ? s.correct / s.attempts : 0;
  return out;
}

/** Topics the student has tried, weakest first. */
export function weakTopics(stats: Record<string, TopicStat>, limit = 3): TopicStat[] {
  return Object.values(stats)
    .filter((s) => s.attempts >= 2 && s.skill < START_RATING + 40)
    .sort((a, b) => a.skill - b.skill || a.accuracy - b.accuracy)
    .slice(0, limit);
}

export function dueIds(progress: Record<string, QProgress>, now: number): string[] {
  return Object.entries(progress)
    .filter(([, p]) => p.due != null && p.due <= now)
    .sort((a, b) => (a[1].due ?? 0) - (b[1].due ?? 0))
    .map(([id]) => id);
}

function shuffle<T>(xs: T[]): T[] {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** A smart drill of `size` MCQs. */
export function buildDrill(
  progress: Record<string, QProgress>,
  skill: Record<string, number>,
  size = 10,
  now = Date.now()
): string[] {
  const mcq = QUESTIONS.filter((q) => q.type === "mcq" && q.answer);
  const picked = new Set<string>();
  const take = (ids: string[], n: number) => {
    for (const id of ids) {
      if (picked.size >= size || n <= 0) break;
      if (!picked.has(id)) {
        picked.add(id);
        n--;
      }
    }
  };

  const due = dueIds(progress, now).filter((id) => mcq.some((q) => q.id === id));
  take(due, Math.round(size * 0.5));

  const stats = topicStats(progress, skill);
  const weak = new Set(weakTopics(stats, 3).map((s) => s.topic));
  const weakPool = shuffle(
    mcq.filter((q) => weak.has(q.topic) && !(progress[q.id]?.lastCorrect)).map((q) => q.id)
  );
  take(weakPool, Math.round(size * 0.35));

  const fresh = shuffle(mcq.filter((q) => !progress[q.id]?.attempts).map((q) => q.id));
  take(fresh, size - picked.size);

  // Bank too small or everything answered: top up with the least-recent.
  const rest = mcq
    .map((q) => q.id)
    .sort((a, b) => (progress[a]?.lastAt ?? 0) - (progress[b]?.lastAt ?? 0));
  take(rest, size - picked.size);

  return shuffle(Array.from(picked));
}
