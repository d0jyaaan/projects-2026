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
import AsyncStorage from "@react-native-async-storage/async-storage";
import { countRows, selectAll } from "../lib/supabase";
import { SubjectId, isSubjectId } from "./subjects";
import { BankData, englishName, loadedTags, Paper, Question, QuestionMeta, registerFigures, setBank, Tag, TagEdge, tagName } from "./bank";

const SUBJECT_KEY = "qbank.subject";
const COUNTS_KEY = "qbank.counts.v1";
const cacheKey = (s: SubjectId) => `qbank.index.v1.${s}`;
// Ids carry a subject prefix (FZ-, KM-), so one cache serves all subjects.
const FULL_KEY = "qbank.full.v1";
/** The subject whose bank is loaded now; used by server-side search. */
let SUBJECT: SubjectId = "fizik";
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

async function remoteVersion(subject: SubjectId): Promise<number | null> {
  const rows = await selectAll<{ version: number }>("bank_versions", `select=version&subject=eq.${subject}`);
  return rows[0]?.version ?? null;
}

async function download(subject: SubjectId, version: number): Promise<Cached> {
  const s = `subject=eq.${subject}`;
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

async function readCache(subject: SubjectId): Promise<Cached | null> {
  try {
    const raw = await AsyncStorage.getItem(cacheKey(subject));
    return raw ? (JSON.parse(raw) as Cached) : null;
  } catch {
    return null;
  }
}

/** Questions per subject, for the subjects that have a bank in Supabase. */
export type SubjectCounts = Partial<Record<SubjectId, number>>;

async function fetchCounts(): Promise<SubjectCounts> {
  const rows = await selectAll<{ subject: string }>("bank_versions", "select=subject");
  const ids = rows.map((r) => r.subject).filter(isSubjectId);
  const counts = await Promise.all(ids.map((s) => countRows("questions", `select=id&subject=eq.${s}`)));
  const out: SubjectCounts = {};
  ids.forEach((s, i) => {
    if (counts[i] !== 0) out[s] = counts[i] ?? undefined;
  });
  return out;
}

interface BankValue {
  /** Bumps each time a bank is swapped in (new copy or another subject). */
  version: number;
  questionCount: number;
  /** A bank is in memory. Home and the subject list work without one. */
  ready: boolean;
  /** Subjects a student can open, with their question counts. */
  counts: SubjectCounts;
  subject: SubjectId;
  /** Switches the bank; the old one stays in memory until the new one is in. */
  setSubject: (s: SubjectId) => void;
  /** True while a picked subject is still downloading. */
  switching: boolean;
  /** Set when the last picked subject couldn't be loaded (not uploaded yet, or offline). */
  switchError: SubjectId | null;
  refresh: () => Promise<void>;
}

const Ctx = createContext<BankValue | undefined>(undefined);

export function BankProvider({ children }: { children: React.ReactNode }) {
  const [version, setVersion] = useState(0);
  const [count, setCount] = useState(0);
  const [ready, setReady] = useState(false);
  const [counts, setCounts] = useState<SubjectCounts>({});
  const [subject, setSubjectState] = useState<SubjectId>("fizik");
  const [switching, setSwitching] = useState(true);
  const [switchError, setSwitchError] = useState<SubjectId | null>(null);
  /** Subject of the bank now in memory, the one asked for last, and the
   * ones being fetched. */
  const loaded = useRef<SubjectId | null>(null);
  const wanted = useRef<SubjectId>("fizik");
  const loading = useRef(new Set<SubjectId>());

  const apply = useCallback((s: SubjectId, data: Cached) => {
    if (wanted.current !== s) return; // the user picked another subject meanwhile
    SUBJECT = s;
    loaded.current = s;
    setBank(data);
    setSubjectState(s);
    setCount(data.questions.length);
    // Not data.version: two subjects can share a version number, and
    // screens recompute when this changes.
    setVersion((n) => n + 1);
    setCounts((c) => ({ ...c, [s]: data.questions.length }));
    setReady(true);
    setSwitching(false);
    setSwitchError(null);
  }, []);

  const load = useCallback(
    async (s: SubjectId) => {
      if (loading.current.has(s)) return;
      loading.current.add(s);
      const cached = await readCache(s);
      if (cached && loaded.current !== s) apply(s, cached);
      try {
        const v = await remoteVersion(s);
        if (v == null || v === cached?.version) {
          if (!cached) throw new Error("The question bank is empty.");
          return;
        }
        const fresh = await download(s, v);
        await AsyncStorage.setItem(cacheKey(s), JSON.stringify(fresh)).catch(() => {});
        apply(s, fresh);
      } catch {
        // Offline with a cache is fine; without one, say so and go back to
        // the bank already in memory, if any.
        if (!cached && wanted.current === s) {
          if (loaded.current) {
            wanted.current = loaded.current;
            setSubjectState(loaded.current);
          }
          setSwitchError(s);
          setSwitching(false);
        }
      } finally {
        loading.current.delete(s);
      }
    },
    [apply]
  );

  const refresh = useCallback(() => load(wanted.current), [load]);

  const setSubject = useCallback(
    (s: SubjectId) => {
      wanted.current = s;
      setSubjectState(s);
      setSwitchError(null);
      AsyncStorage.setItem(SUBJECT_KEY, s).catch(() => {});
      if (loaded.current === s) {
        setSwitching(false);
        return;
      }
      setSwitching(true);
      load(s);
    },
    [load]
  );

  useEffect(() => {
    // Start with the subject picked last time.
    (async () => {
      const saved = await AsyncStorage.getItem(SUBJECT_KEY).catch(() => null);
      if (isSubjectId(saved)) {
        wanted.current = saved;
        setSubjectState(saved);
      }
      load(wanted.current);
    })();
    (async () => {
      const raw = await AsyncStorage.getItem(COUNTS_KEY).catch(() => null);
      if (raw) setCounts((c) => ({ ...JSON.parse(raw), ...c }));
      const fresh = await fetchCounts();
      setCounts((c) => ({ ...c, ...fresh }));
      await AsyncStorage.setItem(COUNTS_KEY, JSON.stringify(fresh));
    })().catch(() => {}); // offline: the saved counts stay
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Ctx.Provider
      value={{ version, questionCount: count, ready, counts, subject, setSubject, switching, switchError, refresh }}
    >
      {children}
    </Ctx.Provider>
  );
}

/** Chapter names for a subject, also when another subject's bank is in
 * memory (then they come from the device cache, or a small download). */
export function useTopicName(subject: SubjectId, lang: "ms" | "en"): (id: string) => string {
  const { version, ready } = useBank();
  const [tags, setTags] = useState<Map<string, Tag> | null>(null);
  const inMemory = ready && SUBJECT === subject;
  useEffect(() => {
    setTags(null);
    if (inMemory) return;
    let alive = true;
    (async () => {
      const list =
        (await readCache(subject))?.tags ??
        (await selectAll<Tag>("tags", `select=id,name,kind,form,aliases&subject=eq.${subject}&kind=eq.chapter`));
      if (alive) setTags(new Map(list.map((t) => [t.id, t])));
    })().catch(() => {}); // offline and never opened on this device
    return () => {
      alive = false;
    };
  }, [subject, inMemory, version]);
  return (id) => {
    if (inMemory) return tagName(id, lang);
    const t = tags?.get(id);
    return t ? (lang === "en" ? englishName(t) : t.name) : "";
  };
}

/** A subject's chapters and topics, also when another subject's bank is in
 * memory. Undefined while they load or when they can't be. */
export function useTags(subject: SubjectId): Tag[] | undefined {
  const { version, ready } = useBank();
  const [found, setFound] = useState<{ subject: SubjectId; tags: Tag[] }>();
  const inMemory = ready && SUBJECT === subject;
  useEffect(() => {
    if (inMemory) return;
    let alive = true;
    (async () => {
      const tags =
        (await readCache(subject))?.tags ??
        (await selectAll<Tag>("tags", `select=id,name,kind,form,aliases&subject=eq.${subject}&order=position`));
      if (alive) setFound({ subject, tags });
    })().catch(() => {}); // offline and never opened on this device
    return () => {
      alive = false;
    };
  }, [subject, inMemory, version]);
  return inMemory ? loadedTags() : found?.subject === subject ? found.tags : undefined;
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
