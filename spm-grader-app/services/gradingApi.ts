import * as FileSystem from "expo-file-system/legacy";
import Constants from "expo-constants";
import { getIdToken } from "../src/lib/firebase";

// --- OCR ---------------------------------------------------------------

export interface OcrResult {
  teks_transkripsi: string;
  bilangan_perkataan: number;
}

export interface SoalanOcrResult {
  teks_soalan: string;
}

// --- Grading -------------------------------------------------------------

export interface BolehDitambahBaik {
  fokus: string;
  cadangan: string;
}

export interface KriteriaSkor {
  markah: number;
  markah_penuh: number;
  kekuatan: string[];
  boleh_ditambah_baik: BolehDitambahBaik[];
}

export interface Kriteria {
  isi_kandungan: KriteriaSkor;
  bahasa: KriteriaSkor;
  gaya_penulisan: KriteriaSkor;
  format_struktur: KriteriaSkor;
}

export interface IsiWajibDipenuhi {
  isi: string;
  dipenuhi: boolean;
  nota: string;
}

export interface GerbangCemerlang {
  bilangan_kesalahan_bahasa: number;
  tahap_kosa_kata: "luas" | "umum";
  layak_cemerlang: boolean;
  had_markah_peratus: number | null;
  penerangan: string;
}

export interface Pemarkahan {
  kriteria: Kriteria;
  isi_wajib_dipenuhi: IsiWajibDipenuhi[];
  gerbang_cemerlang: GerbangCemerlang;
  jumlah_kriteria: number;
  jumlah_kriteria_penuh: number;
  markah_berskala: number;
  markah_akhir: number;
  markah_penuh: number;
  band_prestasi: "Cemerlang" | "Sederhana" | "Lemah";
}

export interface Soalan {
  bahagian: "A" | "B";
  nombor_soalan: number;
  // Optional (not `?: string`'s usual meaning here) because essays graded
  // before this field existed are still sitting in AsyncStorage without
  // it -- always present on a fresh API response, but callers displaying
  // stored history must fall back to something else when it's missing.
  tajuk_ringkas?: string;
  tugasan_ringkas: string;
  isi_wajib: string[];
  bilangan_perkataan: number;
  julat_perkataan_diperlukan: string;
}

export interface KesalahanEjaan {
  kesalahan: string;
  pembetulan: string;
  konteks: string;
  penerangan_ringkas: string;
}

export interface KesalahanStruktur {
  jenis: string;
  lokasi: string;
  konteks: string;
  penerangan: string;
  cadangan: string;
}

export interface KosaKataCadangan {
  asal: string;
  cadangan: string;
  konteks: string;
}

export interface PeribahasaCadangan {
  konteks: string;
  cadangan: string;
  penerangan: string;
}

export interface IdeaTambahan {
  jenis:
    | "isi_hujah_tambahan"
    | "peribahasa_ungkapan"
    | "fakta_data"
    | "kutipan_tokoh"
    | "contoh_konkrit";
  cadangan: string;
  kegunaan: string;
}

export interface GradingResult {
  soalan: Soalan;
  pemarkahan: Pemarkahan;
  kesalahan_ejaan: KesalahanEjaan[];
  kesalahan_struktur: KesalahanStruktur[];
  kosa_kata_cadangan: KosaKataCadangan[];
  peribahasa_cadangan: PeribahasaCadangan[];
  idea_tambahan: IdeaTambahan[];
  langkah_seterusnya: string[];
}

// --- English grading (1119/2 Paper 2) ---------------------------------------
// Independent of the BM types above -- no shared field names or shapes.
// Parts 1-3 share the same criteria/scoring shape (Content/Communicative
// Achievement/Organisation/Language, 5 marks each); only `question` differs.

export interface AreaForImprovementEnglish {
  focus: string;
  suggestion: string;
}

export interface CriterionScoreEnglish {
  score: number;
  max_score: number;
  strengths: string[];
  areas_for_improvement: AreaForImprovementEnglish[];
}

export interface EnglishCriteria {
  content: CriterionScoreEnglish;
  communicative_achievement: CriterionScoreEnglish;
  organisation: CriterionScoreEnglish;
  language: CriterionScoreEnglish;
}

export interface EnglishScoring {
  criteria: EnglishCriteria;
  total_criteria_score: number;
  total_criteria_max: number;
  scaled_score: number;
  final_score: number;
  full_marks: number;
  performance_band: "Excellent" | "Satisfactory" | "Weak";
}

export interface SpellingError {
  mistake: string;
  correction: string;
  context: string;
  brief_explanation: string;
}

export interface StructuralErrorEnglish {
  type: string;
  location: string;
  context: string;
  explanation: string;
  suggestion: string;
}

export interface VocabularySuggestion {
  original: string;
  suggestion: string;
  context: string;
}

export interface IdiomSuggestion {
  context: string;
  idiom: string;
  meaning: string;
  usage_example: string;
}

export interface AdditionalIdeaEnglish {
  type: "additional_argument" | "fact_or_data" | "notable_quote" | "concrete_example";
  suggestion: string;
  usage: string;
}

export interface QuestionEnglishPart1 {
  section: "Part 1";
  question_number: number;
  short_title: string;
  task_summary: string;
  required_points: string[];
  word_count: number;
  required_word_range: string;
}

export interface QuestionEnglishPart2 {
  section: "Part 2";
  question_number: number;
  short_title: string;
  task_summary: string;
  required_points: string[];
  word_count: number;
  required_word_range: string;
}

export interface QuestionEnglishPart3 {
  section: "Part 3";
  question_number: number;
  genre: "story" | "report" | "review";
  short_title: string;
  task_summary: string;
  required_points: string[];
  word_count: number;
  required_word_range: string;
}

export interface GradingResultEnglish {
  question: QuestionEnglishPart1 | QuestionEnglishPart2 | QuestionEnglishPart3;
  scoring: EnglishScoring;
  spelling_errors: SpellingError[];
  structural_errors: StructuralErrorEnglish[];
  vocabulary_suggestions: VocabularySuggestion[];
  idiom_suggestions: IdiomSuggestion[];
  additional_ideas: AdditionalIdeaEnglish[];
  next_steps: string[];
}

// --- Client ----------------------------------------------------------------

// Different runtimes expose the app config's `extra` block under different
// paths: a normal local/EAS build uses `expoConfig`, but Snack (and older
// classic-manifest environments) may only populate the deprecated
// `manifest`, or the newer Expo Updates `manifest2` (nested under
// `extra.expoClient.extra`). Check all three so this works everywhere.
const rawExtra =
  Constants.expoConfig?.extra ??
  Constants.manifest?.extra ??
  (Constants.manifest2 as { extra?: { expoClient?: { extra?: unknown } } } | null)
    ?.extra?.expoClient?.extra ??
  {};

const { apiBaseUrl: rawApiBaseUrl, appKey: rawAppKey } = rawExtra as {
  apiBaseUrl?: string;
  appKey?: string;
};

// Trimmed defensively -- these values are routinely hand-copied into a
// Snack app.json, and a stray trailing newline/space silently turns a
// correct-looking key into a value that never matches the backend.
const apiBaseUrl = rawApiBaseUrl?.trim() || undefined;
const appKey = rawAppKey?.trim() || undefined;

function assertConfigured() {
  const missing = [!apiBaseUrl && "apiBaseUrl", !appKey && "appKey"].filter(Boolean);
  if (missing.length === 0) return;

  throw new Error(
    `API isn't configured -- missing ${missing.join(" and ")} in the app config's extra ` +
      "block. Locally: set API_BASE_URL/APP_SHARED_SECRET in .env (see .env.example). In " +
      "Snack: add an app.json with expo.extra.apiBaseUrl/expo.extra.appKey -- and make sure " +
      "there's no app.config.js also present, since Expo prefers it over app.json and this " +
      "project's app.config.js reads from process.env, which doesn't exist in Snack. After " +
      "editing app.json, fully close Expo Go and rescan a fresh QR: the manifest (where extra " +
      "lives) is only fetched once per connection, so an in-app reload alone won't pick up " +
      "the change."
  );
}

// Without an explicit timeout, a stalled connection (bad network, request
// never reaching the server) spins the UI forever with no error. 300s
// covers a cold Render instance plus real OCR/grading latency, while
// still surfacing a clear error instead of hanging indefinitely.
const REQUEST_TIMEOUT_MS = 300_000;

async function authHeader(): Promise<Record<string, string>> {
  const idToken = await getIdToken();
  return idToken ? { Authorization: `Bearer ${idToken}` } : {};
}

/** Thrown by postJson/getJson on a non-2xx response. Carries the HTTP
 * status so callers can branch on specific codes (e.g. 402 for the
 * free-tier usage limit) instead of parsing the message string. */
export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

// Exported for billingApi.ts, which talks to the same backend and shouldn't
// reimplement auth headers, timeouts, and error handling a second time.
export async function postJson<T>(path: string, body: unknown): Promise<T> {
  assertConfigured();

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-App-Key": appKey as string,
        ...(await authHeader()),
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error(
        `Request timed out after ${REQUEST_TIMEOUT_MS / 1000}s. Check your ` +
          "connection (or try smaller/fewer photos) and try again."
      );
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    const errorBody = await response.text().catch(() => "");
    throw new ApiError(response.status, `Request failed (${response.status}): ${errorBody}`);
  }

  return response.json();
}

// Status polls are cheap, frequent, and shouldn't be held open anywhere
// near as long as the grading call itself.
const POLL_TIMEOUT_MS = 15_000;

export async function getJson<T>(path: string): Promise<T> {
  assertConfigured();

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), POLL_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      method: "GET",
      headers: { "X-App-Key": appKey as string, ...(await authHeader()) },
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error(`Status check timed out after ${POLL_TIMEOUT_MS / 1000}s.`);
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }

  if (!response.ok) {
    const errorBody = await response.text().catch(() => "");
    throw new ApiError(response.status, `Request failed (${response.status}): ${errorBody}`);
  }

  return response.json();
}

async function toBase64Photos(photoUris: string[]): Promise<string[]> {
  return Promise.all(
    photoUris.map((uri) =>
      FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 })
    )
  );
}

/** Converts captured photo URIs to base64 and sends them for OCR transcription. */
export async function ocrEssay(photoUris: string[]): Promise<OcrResult> {
  const base64Photos = await toBase64Photos(photoUris);
  return postJson<OcrResult>("/ocr", { photoUris: base64Photos, kind: "essay" });
}

/**
 * Converts captured photo URIs to base64 and extracts the exam question --
 * including describing any graphic/chart stimulus in words, since Bahagian
 * A questions often include one.
 */
export async function ocrSoalan(photoUris: string[]): Promise<SoalanOcrResult> {
  const base64Photos = await toBase64Photos(photoUris);
  return postJson<SoalanOcrResult>("/ocr", { photoUris: base64Photos, kind: "soalan" });
}

/** Kicks off grading of plain-text question + essay on the server and
 * returns immediately with a job_id -- grading keeps running server-side
 * even if the app is backgrounded or closed. `section` ("A"/"B"/"C") is
 * required for English (picks which of the 3 independent part schemas to
 * grade against) and ignored for BM. Poll the result with
 * getGradingJobStatus(). */
export async function startGradingJob(
  question: string,
  essay: string,
  subject: "bm" | "english" = "bm",
  section?: string
): Promise<string> {
  const { job_id } = await postJson<{ job_id: string; status: "pending" }>("/grade/start", {
    question,
    essay,
    subject,
    section,
  });
  return job_id;
}

export type GradeJobStatus =
  | { status: "pending" }
  | { status: "done"; result: GradingResult | GradingResultEnglish }
  | { status: "error"; error: string };

/** Polls the status of a job started with startGradingJob(). Throws (e.g.
 * on a 404) if the job_id is unknown to the server -- callers should treat
 * that the same as an error result. */
export async function getGradingJobStatus(jobId: string): Promise<GradeJobStatus> {
  const data = await getJson<{
    status: "pending" | "done" | "error";
    result: GradingResult | GradingResultEnglish | null;
    error: string | null;
  }>(`/grade/status/${jobId}`);

  if (data.status === "done" && data.result) {
    return { status: "done", result: data.result };
  }
  if (data.status === "error") {
    return { status: "error", error: data.error ?? "Grading failed." };
  }
  return { status: "pending" };
}
