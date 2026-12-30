/** Progress maths: a 0-100 score per concept from recent answers, a review
 * schedule for missed questions, and the drill picker. Pure functions.
 * spm-grading-api/practice.py still has the older rules; update it to match
 * before progress syncs to the server. */
import { basicsOf, getQuestion, QuestionMeta as Question, QUESTIONS } from "./bank";
import { subjectOf } from "./subjects";

export interface QProgress {
  attempts: number;
  /** Attempts that earned at least PASS of the marks. */
  correct: number;
  lastChoice?: string;
  lastCorrect?: boolean;
  lastAt?: number;
  /** Structured questions: the marks the student gave themselves last time. */
  lastMarks?: { got: number; outOf: number };
  /** Set when the question went out in a downloaded PDF. */
  done?: boolean;
  doneAt?: number;
  bookmarked?: boolean;
  /** Review schedule for questions that were missed. */
  due?: number;
  intervalDays?: number;
  /** The next review shows another question on the same concept first. */
  swap?: boolean;
  concept?: string;
}

export interface Attempt {
  id: string;
  topic: string;
  /** Empty for structured questions. */
  choice: string;
  correct: boolean;
  at: number;
  ms: number;
  /** Share of the marks, 0-1. Answers saved before self-marking lack it. */
  score?: number;
  tags?: string[];
}

/** Below this share of the marks, a question counts as missed. */
export const PASS = 0.6;
/** Weak: a score under WEAK_BELOW after at least MIN_ANSWERS answers. */
export const WEAK_BELOW = 60;
export const MIN_ANSWERS = 4;
/** A topic that was weak counts as fixed from this score. */
export const FIXED_AT = 75;
/** An answer loses half its weight after this many newer ones. */
const HALF_LIFE = 10;
const DAY = 24 * 60 * 60 * 1000;

/** Midnight at the start of the day `days` from now. */
function dayStart(now: number, days: number): number {
  return new Date(now + days * DAY).setHours(0, 0, 0, 0);
}

export function conceptsIn(q: Pick<Question, "tags" | "topic">): string[] {
  return q.tags?.length ? q.tags : [q.topic];
}

/** Whether the app can score an answer to this question. */
export function canScore(q: Question): boolean {
  return q.type === "mcq" ? !!q.answer : q.marks > 0;
}

// ---------- Scores ----------

export interface Score {
  id: string;
  /** Answers behind the score. */
  n: number;
  /** 0-100. */
  percent: number;
}

export function isWeak(s: Pick<Score, "n" | "percent">): boolean {
  return s.n >= MIN_ANSWERS && s.percent < WEAK_BELOW;
}

const weakestFirst = (a: Score, b: Score) => a.percent - b.percent || b.n - a.n;

/** Every concept answered so far, weakest first. `log` is oldest first and
 * holds one subject. */
export function conceptScores(log: Attempt[]): Score[] {
  const keep = Math.pow(0.5, 1 / HALF_LIFE);
  const by = new Map<string, { n: number; sum: number; weight: number }>();
  for (const a of log) {
    const tags = a.tags ?? getQuestion(a.id)?.tags ?? [];
    for (const c of conceptsIn({ tags, topic: a.topic })) {
      const d = by.get(c) ?? { n: 0, sum: 0, weight: 0 };
      d.n += 1;
      d.sum = d.sum * keep + (a.score ?? (a.correct ? 1 : 0));
      d.weight = d.weight * keep + 1;
      by.set(c, d);
    }
  }
  return [...by.entries()]
    .map(([id, d]) => ({ id, n: d.n, percent: Math.round((100 * d.sum) / d.weight) }))
    .sort(weakestFirst);
}

/** Every chapter answered so far, weakest first: the average of its
 * concepts, where one with fewer than MIN_ANSWERS answers counts for less. */
export function chapterScores(log: Attempt[]): Score[] {
  const by = new Map<string, Attempt[]>();
  for (const a of log) by.set(a.topic, [...(by.get(a.topic) ?? []), a]);
  return [...by.entries()]
    .map(([id, items]) => {
      let sum = 0;
      let weight = 0;
      for (const c of conceptScores(items)) {
        const w = Math.min(c.n, MIN_ANSWERS);
        sum += w * c.percent;
        weight += w;
      }
      return { id, n: items.length, percent: Math.round(sum / weight) };
    })
    .sort(weakestFirst);
}

// ---------- Levels ----------

export const MAX_LEVEL = 5;
/** The score each level starts at. Under level 3 is weak, level 4 is fixed. */
const LEVEL_AT = [0, 20, 40, WEAK_BELOW, FIXED_AT, 90];
/** Answers behind each level, so one lucky answer can't fill it. */
const TOPIC_STEP = 2;
const CHAPTER_STEP = 5;

/** A score as a level from 0 to MAX_LEVEL; the fraction is the way to the
 * next one. */
export function mastery(s: Pick<Score, "n" | "percent"> | undefined, step = TOPIC_STEP): number {
  if (!s) return 0;
  let level = MAX_LEVEL;
  while (level > 0 && s.percent < LEVEL_AT[level]) level--;
  const next = LEVEL_AT[level + 1];
  const byScore = next == null ? level : level + (s.percent - LEVEL_AT[level]) / (next - LEVEL_AT[level]);
  return Math.min(byScore, s.n / step);
}

export const chapterMastery = (s?: Score) => mastery(s, CHAPTER_STEP);

// ---------- Weak topics over time ----------

export interface Journey extends Score {
  /** The lowest score it has had since MIN_ANSWERS answers. */
  low: number;
  state: "weak" | "improving" | "fixed";
}

/** Every concept that is or has been weak, weakest first. `log` is oldest
 * first and holds one subject. */
export function journeys(log: Attempt[]): Journey[] {
  const keep = Math.pow(0.5, 1 / HALF_LIFE);
  const by = new Map<string, { n: number; sum: number; weight: number; low: number }>();
  for (const a of log) {
    const tags = a.tags ?? getQuestion(a.id)?.tags ?? [];
    for (const c of conceptsIn({ tags, topic: a.topic })) {
      const d = by.get(c) ?? { n: 0, sum: 0, weight: 0, low: 100 };
      d.n += 1;
      d.sum = d.sum * keep + (a.score ?? (a.correct ? 1 : 0));
      d.weight = d.weight * keep + 1;
      if (d.n >= MIN_ANSWERS) d.low = Math.min(d.low, Math.round((100 * d.sum) / d.weight));
      by.set(c, d);
    }
  }
  return [...by.entries()]
    .filter(([, d]) => d.low < WEAK_BELOW)
    .map(([id, d]) => {
      const percent = Math.round((100 * d.sum) / d.weight);
      const state: Journey["state"] = percent < WEAK_BELOW ? "weak" : percent < FIXED_AT ? "improving" : "fixed";
      return { id, n: d.n, percent, low: d.low, state };
    })
    .sort(weakestFirst);
}

/** The concept to go over before this one: a weak one it builds on, or
 * one with too few answers to tell. */
export function basicFor(concept: string, scores: Map<string, Score>): string | undefined {
  const basics = basicsOf(concept).filter((id) => QUESTIONS.some((q) => canScore(q) && conceptsIn(q).includes(id)));
  const weak = basics.filter((id) => scores.has(id) && isWeak(scores.get(id)!));
  weak.sort((a, b) => scores.get(a)!.percent - scores.get(b)!.percent);
  return weak[0] ?? basics.find((id) => (scores.get(id)?.n ?? 0) < MIN_ANSWERS);
}

export interface TopicStat {
  answered: number; // distinct questions answered
  total: number; // questions in bank
}

export function topicStats(progress: Record<string, QProgress>): Record<string, TopicStat> {
  const out: Record<string, TopicStat> = {};
  for (const q of QUESTIONS) {
    const s = (out[q.topic] ??= { answered: 0, total: 0 });
    s.total += 1;
    if (progress[q.id]?.attempts) s.answered += 1;
  }
  return out;
}

// ---------- Reviews ----------

/** Missed: another question on the concept tomorrow, then this one after
 * 3, 8 and 20 days. Getting it right before it is due changes nothing. */
export function schedule(
  p: QProgress,
  correct: boolean,
  now: number,
  concept?: string
): Pick<QProgress, "due" | "intervalDays" | "swap" | "concept"> {
  if (!correct) return { due: dayStart(now, 1), intervalDays: 1, swap: true, concept };
  if (p.intervalDays == null) return {};
  if (p.due != null && p.due > now) return { due: p.due, intervalDays: p.intervalDays, swap: p.swap, concept: p.concept };
  const next = Math.ceil(p.intervalDays * 2.5);
  if (next > 21) return { due: undefined, intervalDays: undefined, swap: undefined, concept: undefined };
  return { due: dayStart(now, next), intervalDays: next, swap: undefined, concept: p.concept };
}

/** Saves one answer. If it stood in for a missed question on the same
 * concept, that question moves on to its next review. */
export function applyResult(
  progress: Record<string, QProgress>,
  q: Question,
  result: { score: number; choice?: string; marks?: { got: number; outOf: number } },
  now: number
): Record<string, QProgress> {
  const correct = result.score >= PASS;
  const prev = progress[q.id] ?? { attempts: 0, correct: 0 };
  const concepts = conceptsIn(q);
  const out = {
    ...progress,
    [q.id]: {
      ...prev,
      attempts: prev.attempts + 1,
      correct: prev.correct + (correct ? 1 : 0),
      lastChoice: result.choice,
      lastMarks: result.marks,
      lastCorrect: correct,
      lastAt: now,
      ...schedule(prev, correct, now, concepts[0]),
    },
  };
  const waiting = dueIds(progress, now).find((id) => {
    const p = progress[id];
    return id !== q.id && p.swap && !!p.concept && concepts.includes(p.concept) && subjectOf(id) === subjectOf(q.id);
  });
  if (waiting) out[waiting] = { ...progress[waiting], swap: undefined, intervalDays: 3, due: dayStart(now, 3) };
  return out;
}

export function dueIds(progress: Record<string, QProgress>, now: number): string[] {
  return Object.entries(progress)
    .filter(([, p]) => p.due != null && p.due <= now)
    .sort((a, b) => (a[1].due ?? 0) - (b[1].due ?? 0))
    .map(([id]) => id);
}

/** The questions to show for these due reviews: the missed question, or on
 * the first review another one on its concept. Needs the bank loaded. */
export function reviewIds(due: string[], progress: Record<string, QProgress>): string[] {
  const used = new Set(due);
  const out: string[] = [];
  for (const id of due) {
    const q = getQuestion(id);
    if (!q) continue;
    const p = progress[id];
    const other = p?.swap && p.concept ? practiceOrder(p.concept, progress, q.type).find((x) => !used.has(x)) : undefined;
    if (other) used.add(other);
    out.push(other ?? id);
  }
  return out;
}

// ---------- Picking questions ----------

function shuffle<T>(xs: T[]): T[] {
  const a = xs.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** A concept's questions: untried first, then missed, then the rest, oldest
 * first. Questions already booked for a review come last. */
function practiceOrder(concept: string, progress: Record<string, QProgress>, type: Question["type"]): string[] {
  const rank = (id: string) => {
    const p = progress[id];
    if (!p?.attempts) return 0;
    if (p.due != null) return 3;
    return p.lastCorrect ? 2 : 1;
  };
  return shuffle(QUESTIONS.filter((q) => q.type === type && canScore(q) && conceptsIn(q).includes(concept)))
    .map((q) => q.id)
    .sort((a, b) => rank(a) - rank(b) || (progress[a]?.lastAt ?? 0) - (progress[b]?.lastAt ?? 0));
}

/** Drills use multiple choice where the subject has it. */
function drillType(): Question["type"] {
  return QUESTIONS.some((q) => q.type === "mcq" && q.answer) ? "mcq" : "structured";
}

/** Structured questions take longer, so those drills are shorter. */
export function drillSize(): number {
  return drillType() === "mcq" ? 10 : 5;
}

/** Practice on one concept. */
export function conceptDrill(concept: string, progress: Record<string, QProgress>, size: number): string[] {
  const type = drillType();
  const ids = practiceOrder(concept, progress, type);
  return (ids.length || type === "structured" ? ids : practiceOrder(concept, progress, "structured")).slice(0, size);
}

/** Another multiple-choice question on what this one tested, to try later in
 * the same drill. Leaves out the drill's own questions and any booked for a
 * review. */
export function followUp(q: Question, progress: Record<string, QProgress>, inDrill: string[]): string | undefined {
  if (q.type !== "mcq") return undefined;
  for (const c of conceptsIn(q)) {
    const id = practiceOrder(c, progress, "mcq").find((x) => x !== q.id && !inDrill.includes(x) && progress[x]?.due == null);
    if (id) return id;
  }
  return undefined;
}

/** One question from each of these concepts, to check they have stuck. */
export function retest(concepts: string[], progress: Record<string, QProgress>, size = drillSize()): string[] {
  const out: string[] = [];
  for (const c of concepts) {
    if (out.length >= size) break;
    const id = practiceOrder(c, progress, drillType()).find((x) => !out.includes(x));
    if (id) out.push(id);
  }
  return shuffle(out);
}

/** Questions for a printed paper, shared evenly between these concepts.
 * Leaves out printed questions and ones last answered correctly. */
export function topicPaper(concepts: string[], progress: Record<string, QProgress>, size: number, skip: string[] = []): string[] {
  const used = new Set(skip);
  const lists = concepts.map((c) =>
    [...practiceOrder(c, progress, "mcq"), ...practiceOrder(c, progress, "structured")].filter(
      (id) => !used.has(id) && !progress[id]?.done && !progress[id]?.lastCorrect
    )
  );
  const out: string[] = [];
  for (let i = 0; out.length < size && lists.some((l) => i < l.length); i++) {
    for (const l of lists) {
      if (out.length < size && i < l.length && !used.has(l[i])) {
        used.add(l[i]);
        out.push(l[i]);
      }
    }
  }
  return out;
}

/** A drill of about 40% due reviews, 40% weakest concepts and 20% new
 * questions. A group that runs short leaves its places to the others.
 * `log` holds the loaded subject only. */
export function buildDrill(progress: Record<string, QProgress>, log: Attempt[], size = drillSize(), now = Date.now()): string[] {
  const type = drillType();
  const pool = QUESTIONS.filter((q) => q.type === type && canScore(q));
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
  const share = Math.round(size * 0.4);

  const reviews = reviewIds(dueIds(progress, now), progress);
  take(reviews, share);

  // Weak concepts first, then low scores that need more answers to be sure.
  const scores = conceptScores(log);
  const weak = scores.filter(isWeak);
  const unsure = scores.filter((s) => s.n < MIN_ANSWERS && s.percent < WEAK_BELOW);
  const focus = [...weak, ...unsure].slice(0, 2);
  const lists = focus.map((s) =>
    practiceOrder(s.id, progress, type).filter((id) => progress[id]?.due == null && !progress[id]?.lastCorrect)
  );
  const end = picked.size + share;
  lists.forEach((ids, i) => take(ids, Math.ceil((end - picked.size) / (lists.length - i))));

  const weakIds = new Set(weak.map((s) => s.id));
  const fresh = shuffle(pool.filter((q) => !progress[q.id]?.attempts && !conceptsIn(q).some((c) => weakIds.has(c))).map((q) => q.id));
  take(fresh, size - 2 * share);

  // Fill the places left over.
  take(reviews, size);
  for (const ids of lists) take(ids, share);
  take(fresh, size);
  take(
    pool.map((q) => q.id).sort((a, b) => (progress[a]?.lastAt ?? 0) - (progress[b]?.lastAt ?? 0)),
    size
  );
  return shuffle([...picked]);
}
