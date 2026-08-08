import { HistoryItem } from "../../services/historyStorage";
import { Subject } from "../types";

/** Falls back to "bm" for essays graded before the subject field existed
 * -- the app was BM-only until then, so that's the correct default. */
export function itemSubject(item: HistoryItem): Subject {
  return item.subject ?? "bm";
}

export function filterBySubject(items: HistoryItem[], subject: Subject): HistoryItem[] {
  return items.filter((item) => itemSubject(item) === subject);
}

export type TimeRange = "7d" | "30d" | "90d" | "all";
export type BahagianFilter = "Semua" | "A" | "B";
export type CriteriaKey = "keseluruhan" | "isi_kandungan" | "bahasa" | "gaya_penulisan" | "format_struktur";

export const TIME_RANGE_LABELS: Record<TimeRange, string> = {
  "7d": "7 Hari",
  "30d": "30 Hari",
  "90d": "90 Hari",
  all: "Semua",
};

export const CRITERIA_LABELS: Record<CriteriaKey, string> = {
  keseluruhan: "Keseluruhan",
  isi_kandungan: "Isi Kandungan",
  bahasa: "Bahasa",
  gaya_penulisan: "Gaya Penulisan",
  format_struktur: "Format & Struktur",
};

const RANGE_DAYS: Record<TimeRange, number | null> = {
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
    if (bahagian !== "Semua" && item.result.soalan.bahagian !== bahagian) return false;
    return true;
  });
}

/** Returns 0-100: markah_akhir/markah_penuh for "keseluruhan", or a single
 * criterion's markah/markah_penuh (each criterion is out of 10) otherwise --
 * normalized to a percentage so bahagian A (out of 30) and B (out of 70)
 * plot on the same scale. */
export function criteriaPercent(item: HistoryItem, criteria: CriteriaKey): number {
  const { pemarkahan } = item.result;
  if (criteria === "keseluruhan") {
    return (pemarkahan.markah_akhir / pemarkahan.markah_penuh) * 100;
  }
  const skor = pemarkahan.kriteria[criteria];
  return (skor.markah / skor.markah_penuh) * 100;
}

export interface ChartPoint {
  item: HistoryItem;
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

export interface BandCounts {
  Cemerlang: number;
  Sederhana: number;
  Lemah: number;
}

export function countByBand(items: HistoryItem[]): BandCounts {
  const counts: BandCounts = { Cemerlang: 0, Sederhana: 0, Lemah: 0 };
  for (const item of items) {
    counts[item.result.pemarkahan.band_prestasi] += 1;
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
  const keys: CriteriaKey[] = ["isi_kandungan", "bahasa", "gaya_penulisan", "format_struktur"];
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

/** Consecutive-day streak, counting back from today. If nothing was
 * graded today, the streak still counts as "alive" through yesterday
 * (matches the usual habit-tracker convention -- it only breaks once a
 * full day is skipped), then walks backward while each prior day has at
 * least one essay. Returns 0 if neither today nor yesterday has one. */
export function computeStreak(items: HistoryItem[]): number {
  const days = new Set(items.map((item) => dayKey(new Date(item.createdAt))));

  const cursor = new Date();
  if (!days.has(dayKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!days.has(dayKey(cursor))) return 0;
  }

  let streak = 0;
  while (days.has(dayKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}
