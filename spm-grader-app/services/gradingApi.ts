import * as FileSystem from "expo-file-system";
import Constants from "expo-constants";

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

const { apiBaseUrl, appKey } = rawExtra as {
  apiBaseUrl?: string;
  appKey?: string;
};

function assertConfigured() {
  if (!apiBaseUrl || !appKey) {
    throw new Error(
      "API isn't configured. Set API_BASE_URL and APP_SHARED_SECRET " +
        "before starting the app (see .env.example)."
    );
  }
}

// Without an explicit timeout, a stalled connection (bad network, request
// never reaching the server) spins the UI forever with no error. 300s
// covers a cold Render instance plus real OCR/grading latency, while
// still surfacing a clear error instead of hanging indefinitely.
const REQUEST_TIMEOUT_MS = 300_000;

async function postJson<T>(path: string, body: unknown): Promise<T> {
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
    throw new Error(`Request failed (${response.status}): ${errorBody}`);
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

/** Grades plain-text question + essay. Never sends images. */
export async function gradeSubmission(
  question: string,
  essay: string
): Promise<GradingResult> {
  return postJson<GradingResult>("/grade", { question, essay });
}
