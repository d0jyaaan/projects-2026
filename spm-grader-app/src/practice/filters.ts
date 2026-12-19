import { chapterIndex, getTag, paperCode, QuestionMeta, QUESTIONS, regionOf } from "./bank";
import { QProgress } from "./skill";

export type StatusFilter = "all" | "new" | "answered" | "wrong" | "correct" | "due" | "done" | "notDone" | "bookmarked";
export type SortKey = "paper" | "newest" | "missed" | "chapter";

export interface QuestionFilter {
  text: string;
  form: 0 | 4 | 5;
  chapters: string[];
  concepts: string[];
  years: number[];
  regions: string[];
  papers: string[];
  type: "all" | "mcq" | "structured";
  status: StatusFilter;
  diagram: "any" | "with" | "without";
  sort: SortKey;
}

export const EMPTY_FILTER: QuestionFilter = {
  text: "",
  form: 0,
  chapters: [],
  concepts: [],
  years: [],
  regions: [],
  papers: [],
  type: "all",
  status: "all",
  diagram: "any",
  sort: "chapter",
};

export const STATUS_LABEL: Record<StatusFilter, string> = {
  all: "All",
  new: "Not tried",
  answered: "Answered",
  wrong: "Got wrong",
  correct: "Got right",
  due: "Due for review",
  done: "Completed",
  notDone: "Fresh (not tried or printed)",
  bookmarked: "Flagged",
};

export const SORT_LABEL: Record<SortKey, string> = {
  chapter: "Chapter",
  paper: "Paper order",
  newest: "Newest paper",
  missed: "Most missed",
};

function matchStatus(p: QProgress | undefined, s: StatusFilter, now: number): boolean {
  switch (s) {
    case "all":
      return true;
    case "new":
      return !p?.attempts;
    case "answered":
      return !!p?.attempts;
    case "wrong":
      return !!p?.attempts && p.lastCorrect === false;
    case "correct":
      return !!p?.attempts && p.lastCorrect === true;
    case "due":
      return p?.due != null && p.due <= now;
    case "done":
      return !!p?.done;
    case "notDone":
      return !p?.done && !p?.attempts;
    case "bookmarked":
      return !!p?.bookmarked;
  }
}

/** How many filter groups are narrowed (for the "Filters (3)" badge). */
export function activeCount(f: QuestionFilter): number {
  return (
    (f.form ? 1 : 0) +
    (f.chapters.length ? 1 : 0) +
    (f.concepts.length ? 1 : 0) +
    (f.years.length ? 1 : 0) +
    (f.regions.length ? 1 : 0) +
    (f.papers.length ? 1 : 0) +
    (f.type !== "all" ? 1 : 0) +
    (f.status !== "all" ? 1 : 0) +
    (f.diagram !== "any" ? 1 : 0)
  );
}

/** textIds: ids whose question text matched f.text on the server (see
 * remote.searchText). Without it, text only matches ids and tags. */
export function applyFilter(
  f: QuestionFilter,
  progress: Record<string, QProgress>,
  now = Date.now(),
  textIds?: Set<string>
): QuestionMeta[] {
  const text = f.text.trim().toLowerCase();
  const out = QUESTIONS.filter((q) => {
    if (f.form && getTag(q.topic)?.form !== f.form) return false;
    if (f.chapters.length && !f.chapters.includes(q.topic)) return false;
    if (f.concepts.length && !q.tags.some((t) => f.concepts.includes(t))) return false;
    if (f.years.length && !f.years.includes(q.source.year)) return false;
    if (f.regions.length && !f.regions.includes(regionOf(q))) return false;
    if (f.papers.length && !f.papers.includes(paperCode(q))) return false;
    if (f.type !== "all" && q.type !== f.type) return false;
    if (f.diagram === "with" && !q.has_figure) return false;
    if (f.diagram === "without" && q.has_figure) return false;
    if (!matchStatus(progress[q.id], f.status, now)) return false;
    if (text) {
      const hay = `${q.id} ${q.tags.join(" ")}`.toLowerCase();
      if (!hay.includes(text) && !textIds?.has(q.id)) return false;
    }
    return true;
  });

  const num = (q: QuestionMeta) => parseInt(q.source.number, 10) || 0;
  switch (f.sort) {
    case "paper":
      out.sort((a, b) => a.source.paper.localeCompare(b.source.paper) || num(a) - num(b));
      break;
    case "newest":
      out.sort((a, b) => b.source.year - a.source.year || num(a) - num(b));
      break;
    case "missed": {
      const missed = (q: QuestionMeta) => {
        const p = progress[q.id];
        return p ? p.attempts - p.correct : 0;
      };
      out.sort((a, b) => missed(b) - missed(a) || num(a) - num(b));
      break;
    }
    case "chapter":
      out.sort((a, b) => chapterIndex(a.topic) - chapterIndex(b.topic) || num(a) - num(b));
      break;
  }
  return out;
}
