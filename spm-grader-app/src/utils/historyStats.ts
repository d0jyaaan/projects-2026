import { HistoryItem } from "../../services/historyStorage";
import { GradingResult, GradingResultEnglish } from "../../services/gradingApi";
import { Subject } from "../types";

/** Falls back to "bm" for essays graded before the subject field existed
 * -- the app was BM-only until then, so that's the correct default. */
export function itemSubject(item: HistoryItem): Subject {
  return item.subject ?? "bm";
}

export function filterBySubject(items: HistoryItem[], subject: Subject): HistoryItem[] {
  return items.filter((item) => itemSubject(item) === subject);
}

/** English's `question.section` is a "Part N" literal (matching the real
 * exam paper); the app's subject/section picker and history rows use
 * "A"/"B"/"C" codes instead. This is the one place that maps between them. */
const ENGLISH_SECTION_CODE: Record<string, string> = {
  "Part 1": "A",
  "Part 2": "B",
  "Part 3": "C",
};

export interface ResultSummary {
  percent: number;
  finalScore: number;
  fullMarks: number;
  band: string;
  /** Cross-subject bucket for shared charts (pie/calendar dot color):
   * 2 = top band, 1 = mid band, 0 = bottom band. */
  tier: number;
  title: string;
  /** "A"/"B" for BM, "A"/"B"/"C" for English -- pass to sectionsFor(subject)
   * to get a display label. */
  sectionCode: string;
}

/** Single dispatch point for reading a score/band/title out of either
 * subject's result shape -- every screen that needs to display or compare
 * scores across subjects should go through this rather than reaching into
 * `item.result.pemarkahan`/`item.result.scoring` directly. */
export function summarize(item: HistoryItem): ResultSummary {
  if (itemSubject(item) === "english") {
    const result = item.result as GradingResultEnglish;
    const { scoring, question } = result;
    const tier: number =
      scoring.performance_band === "Excellent" ? 2 : scoring.performance_band === "Satisfactory" ? 1 : 0;
    return {
      percent: (scoring.final_score / scoring.full_marks) * 100,
      finalScore: scoring.final_score,
      fullMarks: scoring.full_marks,
      band: scoring.performance_band,
      tier,
      title: question.short_title,
      sectionCode: ENGLISH_SECTION_CODE[question.section] ?? "A",
    };
  }
  const result = item.result as GradingResult;
  const { pemarkahan, soalan } = result;
  const tier: number =
    pemarkahan.band_prestasi === "Cemerlang" ? 2 : pemarkahan.band_prestasi === "Sederhana" ? 1 : 0;
  return {
    percent: (pemarkahan.markah_akhir / pemarkahan.markah_penuh) * 100,
    finalScore: pemarkahan.markah_akhir,
    fullMarks: pemarkahan.markah_penuh,
    band: pemarkahan.band_prestasi,
    tier,
    title: soalan.tajuk_ringkas ?? item.questionText,
    sectionCode: soalan.bahagian,
  };
}

export type TimeRange = "7d" | "30d" | "90d" | "all";
export type BahagianFilter = "Semua" | "A" | "B";
/** "criterion1".."criterion4" are positional -- each subject's 4 criteria
 * map onto them in a fixed order (BM: Isi Kandungan/Bahasa/Gaya
 * Penulisan/Format & Struktur; English: Content/Communicative
 * Achievement/Organisation/Language). Display label depends on subject,
 * see CRITERIA_LABELS. */
export type CriteriaKey = "keseluruhan" | "criterion1" | "criterion2" | "criterion3" | "criterion4";

export const TIME_RANGE_LABELS: Record<TimeRange, string> = {
  "7d": "7 Hari",
  "30d": "30 Hari",
  "90d": "90 Hari",
  all: "Semua",
};

export const CRITERIA_LABELS: Record<Subject, Record<CriteriaKey, string>> = {
  bm: {
    keseluruhan: "Keseluruhan",
    criterion1: "Isi Kandungan",
    criterion2: "Bahasa",
    criterion3: "Gaya Penulisan",
    criterion4: "Format & Struktur",
  },
  english: {
    keseluruhan: "Overall",
    criterion1: "Content",
    criterion2: "Communicative Achievement",
    criterion3: "Organisation",
    criterion4: "Language",
  },
};

export const RANGE_DAYS: Record<TimeRange, number | null> = {
  "7d": 7,
  "30d": 30,
  "90d": 90,
  all: null,
};

/** Filters by both the selected time range (days back from now) and
 * bahagian (A/B), the two filters shared by the chart and pie chart. */
export function filterHistory(
  items: HistoryItem[],
  range: TimeRange,
  bahagian: BahagianFilter
): HistoryItem[] {
  const days = RANGE_DAYS[range];
  const cutoff = days !== null ? Date.now() - days * 24 * 60 * 60 * 1000 : null;

  return items.filter((item) => {
    if (cutoff !== null && new Date(item.createdAt).getTime() < cutoff) return false;
    if (bahagian !== "Semua" && summarize(item).sectionCode !== bahagian) return false;
    return true;
  });
}

/** Returns 0-100: the overall percent for "keseluruhan", or a single
 * criterion's percent otherwise -- normalized so BM (10 marks/criterion)
 * and English (5 marks/criterion) plot on the same scale. */
export function criteriaPercent(item: HistoryItem, criteria: CriteriaKey): number {
  if (criteria === "keseluruhan") return summarize(item).percent;

  if (itemSubject(item) === "english") {
    const { criteria: c } = (item.result as GradingResultEnglish).scoring;
    const skor = {
      criterion1: c.content,
      criterion2: c.communicative_achievement,
      criterion3: c.organisation,
      criterion4: c.language,
    }[criteria];
    return (skor.score / skor.max_score) * 100;
  }

  const { kriteria } = (item.result as GradingResult).pemarkahan;
  const skor = {
    criterion1: kriteria.isi_kandungan,
    criterion2: kriteria.bahasa,
    criterion3: kriteria.gaya_penulisan,
    criterion4: kriteria.format_struktur,
  }[criteria];
  return (skor.markah / skor.markah_penuh) * 100;
}

export interface ChartPoint {
  /** The essay behind the point; practice points carry `detail` instead. */
  item?: HistoryItem;
  detail?: string;
  date: Date;
  percent: number;
}

/** Chronological (oldest-first) points for the line chart, so the x-axis
 * reads left-to-right as time moving forward. */
export function buildChartPoints(items: HistoryItem[], criteria: CriteriaKey): ChartPoint[] {
  return [...items]
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    .map((item) => ({
      item,
      date: new Date(item.createdAt),
      percent: criteriaPercent(item, criteria),
    }));
}

/** Cross-subject tier buckets (see ResultSummary.tier) -- BandPieChart maps
 * these onto whichever subject's real band names it's displaying. */
export interface BandCounts {
  top: number;
  mid: number;
  low: number;
}

export function countByBand(items: HistoryItem[]): BandCounts {
  const counts: BandCounts = { top: 0, mid: 0, low: 0 };
  for (const item of items) {
    const tier = summarize(item).tier;
    if (tier === 2) counts.top += 1;
    else if (tier === 1) counts.mid += 1;
    else counts.low += 1;
  }
  return counts;
}

const dayKey = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

/** Groups every history item (regardless of the range/bahagian filters --
 * the calendar always shows everything) by the calendar day it was
 * graded, keyed "YYYY-MM-DD" in local time. */
export function groupByDay(items: HistoryItem[]): Map<string, HistoryItem[]> {
  const map = new Map<string, HistoryItem[]>();
  for (const item of items) {
    const key = dayKey(new Date(item.createdAt));
    const existing = map.get(key);
    if (existing) existing.push(item);
    else map.set(key, [item]);
  }
  return map;
}

export function dateKey(date: Date): string {
  return dayKey(date);
}

/** The single highest-scoring item by overall percent, or null if empty. */
export function personalBest(items: HistoryItem[]): { item: HistoryItem; percent: number } | null {
  if (items.length === 0) return null;
  let best = items[0];
  let bestPercent = criteriaPercent(best, "keseluruhan");
  for (const item of items.slice(1)) {
    const p = criteriaPercent(item, "keseluruhan");
    if (p > bestPercent) {
      best = item;
      bestPercent = p;
    }
  }
  return { item: best, percent: bestPercent };
}

/** The criterion (excluding "keseluruhan") with the lowest average percent
 * across items, or null if empty -- surfaces where a student should focus. */
export function weakestCriterion(items: HistoryItem[]): { criteria: CriteriaKey; avgPercent: number } | null {
  if (items.length === 0) return null;
  const keys: CriteriaKey[] = ["criterion1", "criterion2", "criterion3", "criterion4"];
  let weakest: CriteriaKey = keys[0];
  let weakestAvg = Infinity;
  for (const key of keys) {
    const avg = items.reduce((sum, item) => sum + criteriaPercent(item, key), 0) / items.length;
    if (avg < weakestAvg) {
      weakestAvg = avg;
      weakest = key;
    }
  }
  return { criteria: weakest, avgPercent: weakestAvg };
}

/** Consecutive days with any activity, counting back from today. A day
 * without activity yet doesn't break it: it stays alive through yesterday. */
export function computeStreak(days: Set<string>): number {
  const cursor = new Date();
  if (!days.has(dayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(dayKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/** Average over the essays for each of the four criteria, in paper order. */
export function criteriaAverages(items: HistoryItem[]): { criteria: CriteriaKey; percent: number }[] {
  if (!items.length) return [];
  const keys: CriteriaKey[] = ["criterion1", "criterion2", "criterion3", "criterion4"];
  return keys.map((criteria) => ({
    criteria,
    percent: Math.round(items.reduce((sum, item) => sum + criteriaPercent(item, criteria), 0) / items.length),
  }));
}

export function averagePercent(items: HistoryItem[]): number | null {
  if (!items.length) return null;
  return Math.round(items.reduce((sum, item) => sum + criteriaPercent(item, "keseluruhan"), 0) / items.length);
}
