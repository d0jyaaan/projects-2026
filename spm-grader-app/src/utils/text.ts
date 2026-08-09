import { HistoryItem } from "../../services/historyStorage";
import { summarize } from "./historyStats";

/** Converts a snake_case jenis value (e.g. "ayat_tidak_jelas") into a
 * readable label ("Ayat Tidak Jelas"). Shared between StrukturItem and
 * HighlightedEssay's struktur tap alerts. */
export function formatJenis(jenis: string): string {
  return jenis
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

/** Short label for a history row: the model's short-title field (BM:
 * tajuk_ringkas, English: question.short_title) when present, falling back
 * to the raw (often paragraph-length) question text for essays graded
 * before that field existed -- numberOfLines={1} still truncates the
 * fallback sensibly. */
export function essayTitle(item: HistoryItem): string {
  return summarize(item).title;
}
