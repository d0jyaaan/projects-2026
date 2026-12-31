/** What a student's marked essays say, for the essay subject page. Every
 * list here is newest first, as useEssays returns it. */
import { GradingResult, GradingResultEnglish } from "../../services/gradingApi";
import { HistoryItem } from "../../services/historyStorage";
import { Subject } from "../types";
import { criteriaPercent, CriteriaKey, itemSubject, summarize } from "../utils/historyStats";
import { formatJenis } from "../utils/text";
import { sectionsFor } from "./subjects";

/** Averages cover this many essays, so old work stops counting. */
export const RECENT_COUNT = 3;
const MISTAKE_ESSAYS = 5;
const SKILLS: CriteriaKey[] = ["criterion1", "criterion2", "criterion3", "criterion4"];

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
export const newestFirst = (items: HistoryItem[]) =>
  [...items].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

export interface SectionMark {
  value: string;
  desc: string;
  /** Average mark over the recent essays; null when none are marked. */
  mark: number | null;
  full: number;
}

export function sectionMarks(items: HistoryItem[], subject: Subject): SectionMark[] {
  return sectionsFor(subject).map(({ value, desc }) => {
    const mine = items.map(summarize).filter((s) => s.sectionCode === value).slice(0, RECENT_COUNT);
    if (!mine.length) return { value, desc, mark: null, full: 0 };
    const full = mine[0].fullMarks;
    return { value, desc, full, mark: Math.round(mean(mine.map((s) => s.percent / 100)) * full) };
  });
}

/** The essay marks added up as on the real paper, once every section has one. */
export function paperTotal(sections: SectionMark[]): { mark: number; full: number } | null {
  if (sections.some((s) => s.mark == null)) return null;
  return {
    mark: sections.reduce((n, s) => n + (s.mark ?? 0), 0),
    full: sections.reduce((n, s) => n + s.full, 0),
  };
}

export interface SkillInsight {
  criteria: CriteriaKey;
  percent: number;
  /** Average of the essays before the recent ones; null until there are some. */
  before: number | null;
  /** What the marker said to improve, newest first. */
  advice: { focus: string; suggestion: string }[];
}

function adviceFor(item: HistoryItem, criteria: CriteriaKey): { focus: string; suggestion: string }[] {
  if (itemSubject(item) === "english") {
    const c = (item.result as GradingResultEnglish).scoring.criteria;
    const part = { criterion1: c.content, criterion2: c.communicative_achievement, criterion3: c.organisation, criterion4: c.language }[
      criteria as "criterion1"
    ];
    return part.areas_for_improvement ?? [];
  }
  const k = (item.result as GradingResult).pemarkahan.kriteria;
  const part = { criterion1: k.isi_kandungan, criterion2: k.bahasa, criterion3: k.gaya_penulisan, criterion4: k.format_struktur }[
    criteria as "criterion1"
  ];
  return (part.boleh_ditambah_baik ?? []).map((b) => ({ focus: b.fokus, suggestion: b.cadangan }));
}

/** Weakest first. */
export function skillInsights(items: HistoryItem[]): SkillInsight[] {
  if (!items.length) return [];
  const recent = items.slice(0, RECENT_COUNT);
  const older = items.slice(RECENT_COUNT);
  return SKILLS.map((criteria) => ({
    criteria,
    percent: Math.round(mean(recent.map((i) => criteriaPercent(i, criteria)))),
    before: older.length ? Math.round(mean(older.map((i) => criteriaPercent(i, criteria)))) : null,
    advice: recent
      .flatMap((i) => adviceFor(i, criteria))
      .filter((a, n, all) => all.findIndex((b) => b.suggestion === a.suggestion) === n)
      .slice(0, 2),
  })).sort((a, b) => a.percent - b.percent);
}

export interface MistakeGroup {
  /** null is spelling; the rest are the marker's own names. */
  name: string | null;
  count: number;
  examples: { wrong: string; fix: string }[];
}

/** The most frequent kinds of mistake in the latest essays. */
export function commonMistakes(items: HistoryItem[]): MistakeGroup[] {
  const groups = new Map<string, MistakeGroup>();
  const add = (name: string | null, wrong: string, fix: string) => {
    const key = name?.toLowerCase() ?? "";
    const g = groups.get(key) ?? { name, count: 0, examples: [] };
    g.count += 1;
    if (g.examples.length < 3) g.examples.push({ wrong, fix });
    groups.set(key, g);
  };
  for (const item of items.slice(0, MISTAKE_ESSAYS)) {
    if (itemSubject(item) === "english") {
      const r = item.result as GradingResultEnglish;
      r.spelling_errors?.forEach((e) => add(null, e.mistake, e.correction));
      r.structural_errors?.forEach((e) => add(formatJenis(e.type), e.context, e.suggestion));
    } else {
      const r = item.result as GradingResult;
      r.kesalahan_ejaan?.forEach((e) => add(null, e.kesalahan, e.pembetulan));
      r.kesalahan_struktur?.forEach((e) => add(formatJenis(e.jenis), e.konteks, e.cadangan));
    }
  }
  return [...groups.values()].sort((a, b) => b.count - a.count).slice(0, 5);
}
