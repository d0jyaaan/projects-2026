/** Makes a full Paper 1 or Paper 2 that runs like a real one.
 *
 * One real trial paper in the bank is the pattern: it gives the topic and
 * marks of every question number. Each number is then filled with a question
 * on the same topic, from about the same place in another paper. Subjects and
 * papers added to the bank later need no extra setup here. */
import { Bilingual, paperCode, QuestionMeta, questionMarks, QUESTIONS } from "./bank";
import { QProgress } from "./skill";
import { SubjectId, subjectName } from "./subjects";

export type ExamCode = "K1" | "K2";

export interface ExamSection {
  /** "" when the paper has no sections. */
  key: "" | "A" | "B" | "C";
  /** Question numbers, first to last. */
  from: number;
  to: number;
  /** How many the student answers. */
  answer: number;
  /** Marks for the answered questions. */
  marks: number;
}

export interface ExamFormat {
  minutes: number;
  marks: number;
  sections: ExamSection[];
}

const SCIENCE: Record<ExamCode, ExamFormat> = {
  K1: { minutes: 75, marks: 40, sections: [{ key: "", from: 1, to: 40, answer: 40, marks: 40 }] },
  K2: {
    minutes: 150,
    marks: 100,
    sections: [
      { key: "A", from: 1, to: 8, answer: 8, marks: 60 },
      { key: "B", from: 9, to: 10, answer: 1, marks: 20 },
      { key: "C", from: 11, to: 11, answer: 1, marks: 20 },
    ],
  },
};

/** The current SPM format of each paper. */
const FORMATS: Record<SubjectId, Record<ExamCode, ExamFormat>> = {
  fizik: SCIENCE,
  kimia: SCIENCE,
  biologi: SCIENCE,
  "matematik-tambahan": {
    K1: {
      minutes: 120,
      marks: 80,
      sections: [
        { key: "A", from: 1, to: 12, answer: 12, marks: 64 },
        { key: "B", from: 13, to: 15, answer: 2, marks: 16 },
      ],
    },
    K2: {
      minutes: 150,
      marks: 100,
      sections: [
        { key: "A", from: 1, to: 7, answer: 7, marks: 50 },
        { key: "B", from: 8, to: 11, answer: 3, marks: 30 },
        { key: "C", from: 12, to: 15, answer: 2, marks: 20 },
      ],
    },
  },
};

export const examFormat = (subject: SubjectId, code: ExamCode): ExamFormat => FORMATS[subject][code];

export function examTitle(subject: SubjectId, code: ExamCode, lang: "ms" | "en"): string {
  return `${subjectName(subject, lang)} ${lang === "ms" ? "Kertas" : "Paper"} ${code[1]}`;
}

const WORDS: Bilingual[] = [
  { ms: "sifar", en: "zero" },
  { ms: "satu", en: "one" },
  { ms: "dua", en: "two" },
  { ms: "tiga", en: "three" },
];

/** "Answer all questions." / "Answer two questions." */
export function sectionRule(s: ExamSection): Bilingual {
  const n = s.to - s.from + 1;
  if (n === 1) return { ms: "Jawab soalan ini.", en: "Answer this question." };
  if (s.answer === n) return { ms: "Jawab semua soalan.", en: "Answer all questions." };
  const w = WORDS[s.answer];
  return { ms: `Jawab mana-mana ${w.ms} soalan.`, en: `Answer any ${w.en} ${s.answer === 1 ? "question" : "questions"}.` };
}

/** Question ids in paper order: index 0 is question 1. */
export interface ExamPaper {
  subject: SubjectId;
  code: ExamCode;
  ids: string[];
}

const numberOf = (q: QuestionMeta) => parseInt(q.source.number, 10) || 0;
const sectionAt = (f: ExamFormat, n: number) => f.sections.find((s) => n >= s.from && n <= s.to);
const size = (f: ExamFormat) => f.sections[f.sections.length - 1].to;
/** Marks a question in an answer-some section carries. */
const choiceMarks = (s: ExamSection) => s.marks / s.answer;
const hasChoice = (s: ExamSection) => s.answer < s.to - s.from + 1;
/** Every question carries the same marks: choice sections and one-question ones. */
const fixedMarks = (s: ExamSection) => hasChoice(s) || s.from === s.to || s.key === "";

/** Questions that can go in this paper: right paper, right kind, answerable. */
function usable(subject: SubjectId, code: ExamCode): QuestionMeta[] {
  const f = examFormat(subject, code);
  const mcq = f.sections[0].key === "";
  return QUESTIONS.filter((q) => {
    if (q.subject !== subject || paperCode(q) !== code) return false;
    const s = sectionAt(f, numberOf(q));
    if (!s) return false;
    if (mcq) return q.type === "mcq" && !!q.answer;
    const m = questionMarks(q);
    return q.type === "structured" && (fixedMarks(s) ? m === choiceMarks(s) : m > 0 && m < 20);
  });
}

interface Slot {
  n: number;
  topic: string;
  marks: number;
}

/** The topic and marks of each number, taken from one real paper. Papers
 * with every question and the right total come first; gaps are filled from
 * the same number in other papers. */
function pattern(subject: SubjectId, code: ExamCode, pool: QuestionMeta[], random: () => number): { slots: Slot[]; paper: string } | null {
  const f = examFormat(subject, code);
  const total = size(f);
  const papers = new Map<string, Map<number, QuestionMeta>>();
  for (const q of pool) {
    const p = papers.get(q.source.paper) ?? new Map<number, QuestionMeta>();
    if (!p.has(numberOf(q))) p.set(numberOf(q), q);
    papers.set(q.source.paper, p);
  }
  const rated = [...papers].map(([id, qs]) => {
    let wrong = total - qs.size;
    for (const s of f.sections) {
      if (fixedMarks(s)) continue;
      let sum = 0;
      for (let n = s.from; n <= s.to; n++) sum += qs.get(n)?.marks ?? 0;
      if (sum !== s.marks) wrong += 1;
    }
    return { id, qs, wrong };
  });
  if (!rated.length) return null;
  const least = Math.min(...rated.map((r) => r.wrong));
  const best = rated.filter((r) => r.wrong === least);
  const chosen = best[Math.floor(random() * best.length)];
  const slots: Slot[] = [];
  for (let n = 1; n <= total; n++) {
    let q = chosen.qs.get(n);
    if (!q) {
      const s = sectionAt(f, n);
      const same = pool.filter((x) => numberOf(x) === n);
      const near = same.length ? same : pool.filter((x) => sectionAt(f, numberOf(x)) === s);
      if (!near.length) return null;
      q = near[Math.floor(random() * near.length)];
    }
    slots.push({ n, topic: q.topic, marks: questionMarks(q) });
  }
  return { slots, paper: chosen.id };
}

interface Taken {
  prints: Set<string>;
  tags: Map<string, number>;
  papers: Map<string, number>;
}

const take = (t: Taken, q: QuestionMeta, by: 1 | -1) => {
  if (by === 1) t.prints.add(q.fingerprint || q.id);
  else t.prints.delete(q.fingerprint || q.id);
  for (const tag of q.tags) t.tags.set(tag, (t.tags.get(tag) ?? 0) + by);
  t.papers.set(q.source.paper, (t.papers.get(q.source.paper) ?? 0) + by);
};

/** Has the student met this question already? */
const seen = (p: QProgress | undefined) => !!p && (!!p.attempts || !!p.done);

/** How badly a question fits a slot; the lowest wins. */
function misfit(q: QuestionMeta, slot: Slot, f: ExamFormat, taken: Taken, progress: Record<string, QProgress>, random: () => number): number {
  let cost = random() * 4;
  if (q.topic !== slot.topic) cost += 200;
  if (sectionAt(f, numberOf(q)) !== sectionAt(f, slot.n)) cost += 1000;
  cost += Math.abs(questionMarks(q) - slot.marks) * 12;
  cost += (Math.abs(numberOf(q) - slot.n) * 12) / size(f);
  // Spread the paper over concepts and sources, and prefer fresh questions.
  for (const tag of q.tags) cost += (taken.tags.get(tag) ?? 0) * 5;
  cost += taken.papers.get(q.source.paper) ?? 0;
  if (seen(progress[q.id])) cost += 9;
  return cost;
}

/** Makes a paper, or null when the bank has too few questions for one.
 * `avoid`: ids to leave out where possible, such as the last paper's. */
export function makeExam(
  subject: SubjectId,
  code: ExamCode,
  progress: Record<string, QProgress>,
  avoid: string[] = [],
  random: () => number = Math.random
): ExamPaper | null {
  const f = examFormat(subject, code);
  const pool = usable(subject, code);
  const plan = pattern(subject, code, pool, random);
  if (!plan) return null;
  const old = new Set(avoid);
  const taken: Taken = { prints: new Set(), tags: new Map(), papers: new Map() };
  const free = (q: QuestionMeta) => !taken.prints.has(q.fingerprint || q.id);
  const cost = (q: QuestionMeta, slot: Slot) =>
    misfit(q, slot, f, taken, progress, random) + (q.source.paper === plan.paper ? 30 : 0) + (old.has(q.id) ? 25 : 0);
  const picked = new Map<number, QuestionMeta>();

  // Scarcest topics choose first, so a common one can't use up their questions.
  const supply = (s: Slot) => pool.filter((q) => q.topic === s.topic && sectionAt(f, numberOf(q)) === sectionAt(f, s.n)).length;
  const order = plan.slots.map((s) => ({ s, k: supply(s) })).sort((a, b) => a.k - b.k);
  for (const { s } of order) {
    let best: QuestionMeta | undefined;
    let low = Infinity;
    for (const q of pool) {
      if (!free(q)) continue;
      const c = cost(q, s);
      if (c < low) {
        low = c;
        best = q;
      }
    }
    // Better no paper than one with a question out of its section.
    if (!best || low >= 1000) return null;
    picked.set(s.n, best);
    take(taken, best, 1);
  }

  // Bring each answer-all section to its exact marks.
  for (const sec of f.sections) {
    if (fixedMarks(sec)) continue;
    const slots = plan.slots.filter((s) => s.n >= sec.from && s.n <= sec.to);
    for (let round = 0; round < 20; round++) {
      const off = sec.marks - slots.reduce((sum, s) => sum + questionMarks(picked.get(s.n)!), 0);
      if (!off) break;
      let best: { s: Slot; q: QuestionMeta } | undefined;
      let low = Infinity;
      for (const s of slots) {
        const now = questionMarks(picked.get(s.n)!);
        for (const q of pool) {
          if (!free(q)) continue;
          const left = Math.abs(off - (questionMarks(q) - now));
          if (left >= Math.abs(off)) continue;
          const c = left * 500 + cost(q, { ...s, marks: questionMarks(q) });
          if (c < low) {
            low = c;
            best = { s, q };
          }
        }
      }
      if (!best) break;
      take(taken, picked.get(best.s.n)!, -1);
      picked.set(best.s.n, best.q);
      take(taken, best.q, 1);
    }
  }
  return { subject, code, ids: plan.slots.map((s) => picked.get(s.n)!.id) };
}

/** Another question for one number: same section, topic and marks. */
export function swapQuestion(
  exam: ExamPaper,
  index: number,
  progress: Record<string, QProgress>,
  tried: string[] = [],
  random: () => number = Math.random
): string | null {
  const f = examFormat(exam.subject, exam.code);
  const pool = usable(exam.subject, exam.code);
  const all = new Map(pool.map((q) => [q.id, q]));
  const now = all.get(exam.ids[index]);
  if (!now) return null;
  const taken: Taken = { prints: new Set(), tags: new Map(), papers: new Map() };
  for (const id of exam.ids) {
    const q = all.get(id);
    if (q) take(taken, q, 1);
  }
  const n = index + 1;
  const slot: Slot = { n, topic: now.topic, marks: questionMarks(now) };
  const skip = new Set(tried);
  let best: QuestionMeta | undefined;
  let low = Infinity;
  for (const q of pool) {
    if (taken.prints.has(q.fingerprint || q.id) || q.topic !== slot.topic || questionMarks(q) !== slot.marks) continue;
    if (sectionAt(f, numberOf(q)) !== sectionAt(f, n)) continue;
    const c = misfit(q, slot, f, taken, progress, random) + (skip.has(q.id) ? 100 : 0);
    if (c < low) {
      low = c;
      best = q;
    }
  }
  return best?.id ?? null;
}

/** Can this subject make this paper from the bank now loaded? */
export function canMakeExam(subject: SubjectId, code: ExamCode): boolean {
  const f = examFormat(subject, code);
  const pool = usable(subject, code);
  return f.sections.every((s) => pool.filter((q) => sectionAt(f, numberOf(q)) === s).length >= (s.to - s.from + 1) * 2);
}

