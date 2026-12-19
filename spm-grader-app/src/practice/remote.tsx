/** Loads the question bank from Supabase.
 *
 * Two layers, so the phone never holds the whole bank:
 *   - The index: one small row per question (topic, tags, paper, answer,
 *     has-figure...), about 150 bytes each, enough for filters, drills and
 *     progress. Cached on the device and re-downloaded only when
 *     bank_versions changes, so new papers arrive without an app update.
 *   - Full questions (text, options, figures, footnotes): fetched when a
 *     question is opened or printed, and kept in a small cache of the
 *     most recent ones (MAX_FULL). Figures are images loaded by URL only
 *     when shown. */
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { selectAll } from "../lib/supabase";
import { useTheme } from "../context/ThemeContext";
import { fontFamily } from "../theme/typography";
import { BankData, Paper, Question, QuestionMeta, registerFigures, setBank, Tag, TagEdge } from "./bank";

const SUBJECT = "fizik";
const CACHE_KEY = `qbank.index.v1.${SUBJECT}`;
const FULL_KEY = `qbank.full.v1.${SUBJECT}`;
const MAX_FULL = 200;

const META_COLS =
  "id,subject,type,topic,tags,difficulty,answer,answer_source,paper_id,year,number,page,fingerprint,status,has_figure,marks,updated_at";

interface Cached extends BankData {
  version: number;
}

type Row<T> = Omit<T, "source"> & { paper_id: string; year: number; number: string; page: number };

function withSource<T extends QuestionMeta>(r: Row<T>): T {
  const { paper_id, year, number, page, ...rest } = r;
  return { ...rest, source: { paper: paper_id, year, number, page } } as unknown as T;
}

async function remoteVersion(): Promise<number | null> {
  const rows = await selectAll<{ version: number }>("bank_versions", `select=version&subject=eq.${SUBJECT}`);
  return rows[0]?.version ?? null;
}

async function download(version: number): Promise<Cached> {
  const s = `subject=eq.${SUBJECT}`;
  const [questions, tags, edges, papers] = await Promise.all([
    selectAll<Row<QuestionMeta>>("questions", `select=${META_COLS}&${s}&order=id`),
    // position = order in the tag file, which is syllabus order.
    selectAll<Tag>("tags", `select=id,name,kind,form,aliases&${s}&order=position`),
    selectAll<{ from_tag: string; to_tag: string; type: TagEdge["type"] }>("tag_edges", `select=from_tag,to_tag,type&${s}`),
    selectAll<Paper>("papers", `select=*&${s}&order=paper_id`),
  ]);
  return {
    version,
    questions: questions.map((r) => withSource<QuestionMeta>(r)),
    tags,
    edges: edges.map((e) => ({ from: e.from_tag, to: e.to_tag, type: e.type })),
    papers,
  };
}

async function readCache(): Promise<Cached | null> {
  try {
    const raw = await AsyncStorage.getItem(CACHE_KEY);
    return raw ? (JSON.parse(raw) as Cached) : null;
  } catch {
    return null;
  }
}

interface BankValue {
  /** Bumps each time a new copy of the bank is swapped in. */
  version: number;
  questionCount: number;
  refresh: () => Promise<void>;
}

const Ctx = createContext<BankValue | undefined>(undefined);

export function BankProvider({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  const [version, setVersion] = useState(0);
  const [count, setCount] = useState(0);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const apply = useCallback((data: Cached) => {
    setBank(data);
    setCount(data.questions.length);
    setVersion(data.version);
    setReady(true);
  }, []);

  const refresh = useCallback(async () => {
    const cached = await readCache();
    if (cached && !ready) apply(cached);
    try {
      const v = await remoteVersion();
      if (v == null || v === cached?.version) {
        if (!cached) throw new Error("The question bank is empty.");
        return;
      }
      const fresh = await download(v);
      await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(fresh)).catch(() => {});
      apply(fresh);
      setError(null);
    } catch (e) {
      // Offline with a cache is fine; without one, show a retry screen.
      if (!cached) setError(e instanceof Error ? e.message : String(e));
    }
  }, [apply, ready]);

  useEffect(() => {
    refresh();
    // Only on start-up; screens can call refresh() for pull-to-refresh.
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 32, backgroundColor: colors.background }}>
        {error ? (
          <>
            <Text style={{ color: colors.text, fontFamily: fontFamily.quicksand.bold, fontSize: 17, marginBottom: 6 }}>
              Can't load the question bank
            </Text>
            <Text style={{ color: colors.subtleText, textAlign: "center", marginBottom: 16 }}>
              Connect to the internet once to download it. After that it works offline.
            </Text>
            <TouchableOpacity
              onPress={() => {
                setError(null);
                refresh();
              }}
              accessibilityRole="button"
              style={{ backgroundColor: colors.heroRing, borderRadius: 999, paddingHorizontal: 20, paddingVertical: 10 }}
            >
              <Text style={{ color: colors.surface, fontFamily: fontFamily.nunito.bold }}>Try again</Text>
            </TouchableOpacity>
          </>
        ) : (
          <ActivityIndicator color={colors.heroRing} />
        )}
      </View>
    );
  }

  return <Ctx.Provider value={{ version, questionCount: count, refresh }}>{children}</Ctx.Provider>;
}

/** Call in any screen that reads the bank, so it re-renders when a new
 * copy arrives. */
export function useBank(): BankValue {
  const v = useContext(Ctx);
  if (!v) throw new Error("useBank must be used inside BankProvider");
  return v;
}

// ---------- Full questions, on demand ----------

/** id -> full record, most recently used last. */
const full = new Map<string, Question>();
let fullLoading: Promise<void> | null = null;
let saveTimer: ReturnType<typeof setTimeout> | null = null;

/** Reads the device cache once; concurrent callers share the same read. */
function loadFullCache(): Promise<void> {
  fullLoading ??= (async () => {
    try {
      const raw = await AsyncStorage.getItem(FULL_KEY);
      for (const q of raw ? (JSON.parse(raw) as Question[]) : []) {
        // Anything fetched while the read was running is newer; keep it.
        if (full.has(q.id)) continue;
        full.set(q.id, q);
        registerFigures(q);
      }
    } catch {
      // A broken cache only costs a re-download.
    }
  })();
  return fullLoading;
}

function remember(q: Question) {
  full.delete(q.id);
  full.set(q.id, q);
  registerFigures(q);
  while (full.size > MAX_FULL) full.delete(full.keys().next().value as string);
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    AsyncStorage.setItem(FULL_KEY, JSON.stringify([...full.values()])).catch(() => {});
  }, 500);
}

/** A cached copy is fresh if the question hasn't changed since. */
function cachedFull(meta: QuestionMeta | undefined, id: string): Question | undefined {
  const q = full.get(id);
  return q && (!meta || q.updated_at === meta.updated_at) ? q : undefined;
}

/** Full records for these ids, from the cache or one Supabase request. */
export async function loadFull(ids: string[], metaOf: (id: string) => QuestionMeta | undefined): Promise<Record<string, Question>> {
  await loadFullCache();
  const out: Record<string, Question> = {};
  const missing: string[] = [];
  for (const id of ids) {
    const q = cachedFull(metaOf(id), id);
    if (q) out[id] = q;
    else missing.push(id);
  }
  for (let i = 0; i < missing.length; i += 50) {
    const chunk = missing.slice(i, i + 50);
    const rows = await selectAll<Row<Question>>("questions", `select=*&id=in.(${chunk.map(encodeURIComponent).join(",")})`);
    for (const r of rows) {
      const q = withSource<Question>(r);
      remember(q);
      out[q.id] = q;
    }
  }
  for (const id of ids) {
    const q = out[id];
    if (q) {
      full.delete(id);
      full.set(id, q); // mark as recently used
    }
  }
  return out;
}

/** The full question for a screen: undefined while it loads, then the
 * record; error is set when it can't be fetched (offline, not cached). */
export function useFullQuestion(meta: QuestionMeta | undefined): { q?: Question; error?: string; retry: () => void } {
  const id = meta?.id;
  const [q, setQ] = useState<Question | undefined>(() => (id ? cachedFull(meta, id) : undefined));
  const [error, setError] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  const live = useRef(id);
  live.current = id;

  useEffect(() => {
    if (!id) return;
    const hit = cachedFull(meta, id);
    setQ(hit);
    setError(undefined);
    if (hit) return;
    loadFull([id], () => meta)
      .then((r) => {
        if (live.current !== id) return;
        if (r[id]) setQ(r[id]);
        else setError("This question isn't available.");
      })
      .catch(() => live.current === id && setError("Can't load this question. Check your connection."));
  }, [id, meta?.updated_at, attempt]); // eslint-disable-line react-hooks/exhaustive-deps

  return { q: q && q.id === id ? q : undefined, error, retry: () => setAttempt((n) => n + 1) };
}

/** Ids whose question text contains `text` (BM or EN), searched on the
 * server so the text never has to be on the phone. */
export async function searchText(text: string): Promise<Set<string>> {
  // Escape ILIKE wildcards (%, _ and backslash) so they match literally,
  // then double-quote the value so commas and brackets ("1,5", "(kinetic)")
  // don't break PostgREST's or=() list. "*" is PostgREST's wildcard, so drop it.
  const t = text.replace(/\*/g, " ").trim();
  if (!t) return new Set();
  const lit = t.replace(/[\\%_]/g, (c) => `\\${c}`);
  const pat = encodeURIComponent(`"*${lit.replace(/[\\"]/g, (c) => `\\${c}`)}*"`);
  const rows = await selectAll<{ id: string }>(
    "questions",
    `select=id&subject=eq.${SUBJECT}&or=(stem->>ms.ilike.${pat},stem->>en.ilike.${pat})`
  );
  return new Set(rows.map((r) => r.id));
}
