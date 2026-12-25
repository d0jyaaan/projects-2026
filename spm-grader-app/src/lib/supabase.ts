/** Read-only Supabase access for the question bank. Plain fetch against
 * the REST and Storage endpoints with the publishable key -- the bank is
 * public-read (row-level security allows SELECT only), so no SDK or
 * sign-in is needed. User data never goes through here; it goes through
 * the grading API, which checks the Firebase sign-in. */
import Constants from "expo-constants";

const extra = (Constants.expoConfig?.extra ?? {}) as {
  supabaseUrl?: string;
  supabaseKey?: string;
};

export const SUPABASE_URL = (extra.supabaseUrl ?? "").replace(/\/$/, "");
const SUPABASE_KEY = extra.supabaseKey ?? "";

export const isSupabaseConfigured = !!SUPABASE_URL && !!SUPABASE_KEY;

/** GET /rest/v1/<table>?<query>, following pages until every row is in. */
export async function selectAll<T>(table: string, query: string, pageSize = 500): Promise<T[]> {
  if (!isSupabaseConfigured) throw new Error("Supabase keys are missing from .env (SUPABASE_URL, SUPABASE_KEY).");
  const out: T[] = [];
  for (let from = 0; ; from += pageSize) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${query}`, {
      headers: {
        apikey: SUPABASE_KEY,
        Accept: "application/json",
        Range: `${from}-${from + pageSize - 1}`,
        "Range-Unit": "items",
      },
    });
    if (!res.ok) throw new Error(`Supabase ${table}: ${res.status} ${await res.text()}`);
    const rows = (await res.json()) as T[];
    out.push(...rows);
    if (rows.length < pageSize) return out;
  }
}

/** How many rows match, without downloading them. */
export async function countRows(table: string, query: string): Promise<number | null> {
  if (!isSupabaseConfigured) return null;
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}?${query}`, {
    headers: { apikey: SUPABASE_KEY, Accept: "application/json", Prefer: "count=exact", Range: "0-0", "Range-Unit": "items" },
  });
  if (!res.ok) return null;
  const total = Number(res.headers.get("content-range")?.split("/")[1]);
  return Number.isFinite(total) ? total : null;
}

/** Public URL of an object in a public Storage bucket. */
export function publicObjectUrl(bucket: string, path: string): string {
  return `${SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}`;
}
