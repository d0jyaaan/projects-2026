/** The question bank as the app sees it: typed records, the tag tree, and
 * small lookups (chapter names, figure URLs, source labels). The data
 * comes from Supabase via ./remote.ts, which calls setBank() once it has
 * loaded (from the device cache or the network). The exported arrays are
 * filled in place, so modules that imported them keep the same objects. */
import { publicObjectUrl } from "../lib/supabase";

export type Lang = "ms" | "en";
export type Bilingual = { ms: string; en: string };

/** The text in one language, or in the other when that one is missing. */
export const textIn = (text: Bilingual, lang: "ms" | "en"): string => text[lang] || text[lang === "en" ? "ms" : "en"];

export interface Footnote {
  type: "print_error" | "skema_disputed" | "wording" | string;
  text: Bilingual;
  expected?: string;
}

export interface QuestionPart {
  label: string;
  stem: Bilingual;
  marks: number;
  suggested_answer: string[] | Bilingual[];
  answer_source?: string;
}

/** What the app keeps for every question: enough to filter, sort, drill,
 * score and label it. Downloaded once as a small index (~350 bytes each). */
export interface QuestionMeta {
  id: string;
  subject: string;
  type: "mcq" | "structured";
  topic: string;
  tags: string[];
  difficulty: number | null;
  answer: string | null;
  answer_source: "skema" | "claude" | string | null;
  source: { paper: string; year: number; number: string; page: number };
  fingerprint: string;
  status: string;
  has_figure: boolean;
  /** 1 for MCQ, total of part marks for structured. */
  marks: number;
  updated_at: string;
}

/** The full record, fetched from Supabase when a question is opened
 * (see remote.tsx: useFullQuestion / loadFull). */
export interface Question extends QuestionMeta {
  stem: Bilingual;
  options: Record<string, Bilingual | string> | null;
  explanation: Bilingual | null;
  parts: QuestionPart[] | null;
  /** path is the Storage object path ("fizik/FZ-000002-1.png"); w/h are
   * pixel sizes so the layout doesn't jump while the image loads. */
  figures: { path: string; role: "stem" | "options"; key?: string; w?: number; h?: number }[];
  footnotes: Footnote[];
}

export interface Paper {
  paper_id: string;
  subject: string;
  year: number;
  source: string;
  set: string | number | null;
  paper: string;
  questions: number;
  answer_scheme: boolean;
}

export interface Tag {
  id: string;
  name: string;
  kind: "chapter" | "concept";
  form: number;
  aliases: string[];
}

export interface TagEdge {
  from: string;
  to: string;
  type: "part_of" | "requires" | "related";
}

export interface BankData {
  questions: QuestionMeta[];
  tags: Tag[];
  edges: TagEdge[];
  papers: Paper[];
}

export interface FigureAsset {
  uri: string;
  w: number;
  h: number;
  /** When the question last changed, so saved copies can be told apart. */
  version: string;
}

export const QUESTIONS: QuestionMeta[] = [];
export const PAPERS: Paper[] = [];
const TAGS: Tag[] = [];
const EDGES: TagEdge[] = [];

const byId = new Map<string, QuestionMeta>();
const tagById = new Map<string, Tag>();
const paperById = new Map<string, Paper>();
const FIGURES = new Map<string, FigureAsset>();

function refill<T>(arr: T[], items: T[]) {
  arr.length = 0;
  arr.push(...items);
}

/** Makes a full question's figures available to figureAsset(). */
export function registerFigures(q: Question) {
  for (const f of q.figures ?? []) {
    if (f.key && f.w && f.h) FIGURES.set(f.key, { uri: publicObjectUrl("figures", f.path), w: f.w, h: f.h, version: q.updated_at });
  }
}

/** Swaps in a new copy of the bank index. Called by remote.ts. */
export function setBank(data: BankData) {
  refill(QUESTIONS, data.questions);
  refill(PAPERS, data.papers);
  refill(TAGS, data.tags);
  refill(EDGES, data.edges);
  byId.clear();
  tagById.clear();
  paperById.clear();
  // FIGURES is kept: it holds figures of full questions already loaded,
  // which stay valid across index updates (registerFigures overwrites).
  for (const q of QUESTIONS) byId.set(q.id, q);
  for (const t of TAGS) tagById.set(t.id, t);
  for (const p of PAPERS) paperById.set(p.paper_id, p);
  refill(CHAPTERS, TAGS.filter((t) => t.kind === "chapter"));
  refill(YEARS, Array.from(new Set(QUESTIONS.map((q) => q.source.year))).sort((a, b) => b - a));
  refill(REGIONS, Array.from(new Set(QUESTIONS.map(regionOf))).filter(Boolean).sort());
  refill(PAPER_CODES, Array.from(new Set(QUESTIONS.map(paperCode))).filter(Boolean).sort());
}

export function getQuestion(id: string): QuestionMeta | undefined {
  return byId.get(id);
}

export function getTag(id: string): Tag | undefined {
  return tagById.get(id);
}

/** Chapters in syllabus order (the order of the tag file). */
export const CHAPTERS: Tag[] = [];

/** English chapter names: the tag file stores BM names plus English
 * aliases; the first alias is the English name. */
const CHAPTER_EN: Record<string, string> = {
  measurement: "Measurement",
  "force-motion-1": "Force and Motion I",
  gravitation: "Gravitation",
  heat: "Heat",
  waves: "Waves",
  "light-optics": "Light and Optics",
  "force-motion-2": "Force and Motion II",
  pressure: "Pressure",
  electricity: "Electricity",
  electromagnetism: "Electromagnetism",
  electronics: "Electronics",
  "nuclear-physics": "Nuclear Physics",
  "quantum-physics": "Quantum Physics",
};

/** Nicer English names than the raw first alias, keyed by that alias. */
const ALIAS_EN: Record<string, string> = {
  "physical quantity": "Physical quantities",
  kepler: "Kepler's laws",
  satellite: "Satellites",
  damping: "Damping and resonance",
  lens: "Lenses",
  microscope: "Optical instruments",
  pascal: "Pascal's principle",
  archimedes: "Archimedes' principle",
  bernoulli: "Bernoulli's principle",
  current: "Current and potential difference",
  emf: "E.m.f. and internal resistance",
  electron: "Electrons",
  diode: "Semiconductor diodes",
  transistor: "Transistors",
  einstein: "Einstein's photoelectric theory",
  "force on current-carrying conductor": "Force on a current-carrying conductor",
};

export function englishName(tag: Tag): string {
  if (CHAPTER_EN[tag.id]) return CHAPTER_EN[tag.id];
  const a = tag.aliases[0] ?? tag.name;
  if (ALIAS_EN[a]) return ALIAS_EN[a];
  return a.charAt(0).toUpperCase() + a.slice(1);
}

/** Concepts that are `part_of` a chapter. */
export function conceptsOf(chapterId: string): Tag[] {
  return EDGES.filter((e) => e.type === "part_of" && e.to === chapterId)
    .map((e) => tagById.get(e.from))
    .filter((t): t is Tag => !!t);
}

/** Concepts linked to a concept by `requires` / `related` -- used to
 * suggest what to revise next after a miss. */
export function relatedConcepts(tagId: string): Tag[] {
  return EDGES.filter((e) => e.type !== "part_of" && (e.from === tagId || e.to === tagId))
    .map((e) => tagById.get(e.from === tagId ? e.to : e.from))
    .filter((t): t is Tag => !!t);
}

/** Concepts a student needs before this one. */
export function basicsOf(tagId: string): string[] {
  return EDGES.filter((e) => e.type === "requires" && e.from === tagId).map((e) => e.to);
}

/** The loaded subject's chapters and topics. */
export const loadedTags = () => TAGS;

/** A tag's name in the given language (BM by default). */
export function tagName(id: string, lang: Lang = "ms"): string {
  const t = tagById.get(id);
  if (!t) return id;
  return lang === "en" ? englishName(t) : t.name;
}

export function chapterIndex(id: string): number {
  return CHAPTERS.findIndex((c) => c.id === id);
}

export function getPaper(id: string): Paper | undefined {
  return paperById.get(id);
}

const SOURCE_NAMES: Record<string, string> = {
  kedah: "Kedah",
  perak: "Perak",
  johor: "Johor",
  selangor: "Selangor",
  mrsm: "MRSM",
  sbp: "SBP",
  kelantan: "Kelantan",
  terengganu: "Terengganu",
  pahang: "Pahang",
  melaka: "Melaka",
  sabah: "Sabah",
  sarawak: "Sarawak",
  perlis: "Perlis",
  "pulau-pinang": "Pulau Pinang",
  "negeri-sembilan": "Negeri Sembilan",
  "wp-kuala-lumpur": "WP Kuala Lumpur",
};

export function sourceName(source: string): string {
  return SOURCE_NAMES[source] ?? source.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

/** "Kedah 2025 · K1 · S12" */
export function sourceLabel(q: QuestionMeta): string {
  const p = paperById.get(q.source.paper);
  if (!p) return `${q.source.year} · S${q.source.number}`;
  const set = p.set ? ` set ${p.set}` : "";
  return `${sourceName(p.source)}${set} ${p.year} · ${p.paper} · S${q.source.number}`;
}

export function paperCode(q: QuestionMeta): string {
  return paperById.get(q.source.paper)?.paper ?? "";
}

export function regionOf(q: QuestionMeta): string {
  return paperById.get(q.source.paper)?.source ?? "";
}

export function optionText(v: Bilingual | string, lang: Lang): string {
  if (typeof v !== "string") return v[lang] || v.ms || v.en;
  // Some papers print both languages in one option ("Graf A / Graph A").
  const m = v.match(/^(.+?) \/ (.+)$/);
  return m ? (lang === "ms" ? m[1] : m[2]) : v;
}

export function figureAsset(key: string | undefined): FigureAsset | undefined {
  return key ? FIGURES.get(key) : undefined;
}

export function questionMarks(q: QuestionMeta): number {
  return q.type === "mcq" ? 1 : q.marks || 0;
}

export const FOOTNOTE_LABEL: Record<string, Bilingual> = {
  print_error: { ms: "Ralat cetakan", en: "Print error" },
  skema_disputed: { ms: "Skema dipertikai", en: "Scheme disputed" },
  wording: { ms: "Susunan kata", en: "Wording" },
};

/** Distinct values for filter menus. */
export const YEARS: number[] = [];
export const REGIONS: string[] = [];
export const PAPER_CODES: string[] = [];

export function countByChapter(): Record<string, number> {
  const out: Record<string, number> = {};
  for (const q of QUESTIONS) out[q.topic] = (out[q.topic] ?? 0) + 1;
  return out;
}

/** Short paper code for list cards: "Kedah · K1 · 2025". */
export function paperTag(q: QuestionMeta): string {
  const p = paperById.get(q.source.paper);
  if (!p) return String(q.source.year);
  const set = p.set ? ` set ${p.set}` : "";
  return `${sourceName(p.source)}${set} · ${p.paper} · ${p.year}`;
}

/** "Bab 2 · Daya dan Gerakan I" or "Ch 2 · Force and Motion I" */
export function chapterLabel(topic: string, lang: Lang = "ms"): string {
  const i = chapterIndex(topic);
  const name = tagName(topic, lang);
  return i >= 0 ? `${lang === "en" ? "Ch" : "Bab"} ${i + 1} · ${name}` : name;
}

/** "Kedah · Paper 1 · 2025 · Q12" (or "Kertas 1" / "S12" in BM). */
export function questionMeta(q: QuestionMeta, lang: Lang = "ms"): string {
  const p = paperById.get(q.source.paper);
  const code = p ? (p.paper === "K1" ? (lang === "en" ? "Paper 1" : "Kertas 1") : p.paper === "K2" ? (lang === "en" ? "Paper 2" : "Kertas 2") : p.paper) : "";
  const where = p ? `${sourceName(p.source)}${p.set ? ` set ${p.set}` : ""}` : "";
  return [where, code, String(q.source.year), `${lang === "en" ? "Q" : "S"}${q.source.number}`].filter(Boolean).join(" · ");
}
