/** Practice state: per-question progress, the attempt log,
 * and the paper being built. Stored on the device with AsyncStorage
 * (one key per user, so two accounts on one phone stay apart). Moves to
 * Supabase with the rest of the question bank later. */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { getQuestion, Lang, QuestionMeta } from "./bank";
import { useBank } from "./remote";
import { SubjectId, subjectName, subjectOf } from "./subjects";
import { applyResult, Attempt, PASS, QProgress } from "./skill";

export type PaperLang = Lang | "both";

export interface PaperDraft {
  title: string;
  subtitle: string;
  ids: string[];
  lang: PaperLang;
  showSources: boolean;
  instructions: boolean;
}

interface Stored {
  v: 1;
  progress: Record<string, QProgress>;
  log: Attempt[];
  /** One draft per subject, so a paper never mixes subjects. */
  papers: Partial<Record<SubjectId, PaperDraft>>;
}

const defaultPaper = (subject: SubjectId): PaperDraft => ({
  title: `Latihan ${subjectName(subject, "ms")}`,
  subtitle: "",
  ids: [],
  lang: "both",
  showSources: true,
  instructions: true,
});

const EMPTY: Stored = { v: 1, progress: {}, log: [], papers: {} };
const MAX_LOG = 3000;

interface PracticeValue extends Stored {
  ready: boolean;
  /** The current subject's paper. */
  paper: PaperDraft;
  /** The app language from Settings. */
  lang: Lang;
  recordAttempt: (id: string, choice: string, ms: number) => boolean;
  /** Marks the student gave themselves on a structured question. */
  recordMarks: (id: string, got: number, outOf: number, ms: number) => boolean;
  /** Why the last answer to this question was wrong. */
  markDone: (ids: string[]) => void;
  toggleBookmark: (id: string) => void;
  /** The viewer's Complete button: marks or unmarks one question done. */
  toggleDone: (id: string) => void;
  setLang: (l: Lang) => void;
  updatePaper: (patch: Partial<PaperDraft>) => void;
  togglePaper: (id: string) => void;
  addToPaper: (ids: string[]) => void;
  movePaper: (from: number, to: number) => void;
  clearPaper: () => void;
  /** Clears the current subject's answers and printed marks. */
  resetProgress: () => void;
  /** Clears every subject's answers, marks and bookmarks. Paper drafts stay. */
  clearAllProgress: () => void;
}

const Ctx = createContext<PracticeValue | undefined>(undefined);

export function PracticeProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { subject } = useBank();
  const key = `practice.v1.${user?.uid ?? "guest"}`;
  const [state, setState] = useState<Stored>(EMPTY);
  const [ready, setReady] = useState(false);
  /** Cleared before the saved answers were read, so they must not come back. */
  const cleared = useRef(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let alive = true;
    cleared.current = false;
    setReady(false);
    AsyncStorage.getItem(key)
      .then((raw) => {
        if (!alive) return;
        if (raw) {
          const { lang: _old, skill: _skill, paper: single, ...parsed } = JSON.parse(raw) as Stored & {
            lang?: string;
            skill?: unknown;
            paper?: PaperDraft;
          };
          // Older versions kept a single draft for all subjects.
          const owner = subjectOf(single?.ids[0] ?? "") ?? "fizik";
          const papers =
            parsed.papers ?? (single ? { [owner]: { ...defaultPaper(owner), ...single, ids: single.ids.filter((id) => subjectOf(id) === owner) } } : {});
          setState({ ...EMPTY, ...parsed, papers, ...(cleared.current && { progress: {}, log: [] }) });
        } else {
          setState(EMPTY);
        }
      })
      .catch(() => setState(EMPTY))
      .finally(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, [key]);

  useEffect(() => {
    if (!ready) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      AsyncStorage.setItem(key, JSON.stringify(state)).catch(() => {});
    }, 300);
  }, [state, ready, key]);

  const save = useCallback((q: QuestionMeta, result: { score: number; choice?: string; marks?: { got: number; outOf: number } }, ms: number) => {
    const now = Date.now();
    const correct = result.score >= PASS;
    setState((s) => ({
      ...s,
      progress: applyResult(s.progress, q, result, now),
      log: [
        ...s.log,
        { id: q.id, topic: q.topic, tags: q.tags, choice: result.choice ?? "", correct, score: result.score, at: now, ms },
      ].slice(-MAX_LOG),
    }));
    return correct;
  }, []);

  const recordAttempt = useCallback(
    (id: string, choice: string, ms: number) => {
      const q = getQuestion(id);
      if (!q || !q.answer) return false;
      return save(q, { score: choice === q.answer ? 1 : 0, choice }, ms);
    },
    [save]
  );

  const recordMarks = useCallback(
    (id: string, got: number, outOf: number, ms: number) => {
      const q = getQuestion(id);
      if (!q || outOf <= 0) return false;
      return save(q, { score: got / outOf, marks: { got, outOf } }, ms);
    },
    [save]
  );

  const markDone = useCallback((ids: string[]) => {
    const now = Date.now();
    setState((s) => {
      const progress = { ...s.progress };
      for (const id of ids) {
        const prev = progress[id] ?? { attempts: 0, correct: 0 };
        progress[id] = { ...prev, done: true, doneAt: prev.doneAt ?? now };
      }
      return { ...s, progress };
    });
  }, []);

  const toggleBookmark = useCallback((id: string) => {
    setState((s) => {
      const prev = s.progress[id] ?? { attempts: 0, correct: 0 };
      return { ...s, progress: { ...s.progress, [id]: { ...prev, bookmarked: !prev.bookmarked } } };
    });
  }, []);

  const toggleDone = useCallback((id: string) => {
    setState((s) => {
      const prev = s.progress[id] ?? { attempts: 0, correct: 0 };
      const done = !prev.done;
      return {
        ...s,
        progress: { ...s.progress, [id]: { ...prev, done, doneAt: done ? Date.now() : undefined } },
      };
    });
  }, []);

  const { lang, setLang } = useLanguage();

  const paper = useMemo(() => state.papers[subject] ?? defaultPaper(subject), [state.papers, subject]);

  const editPaper = useCallback(
    (edit: (p: PaperDraft) => PaperDraft) =>
      setState((s) => ({ ...s, papers: { ...s.papers, [subject]: edit(s.papers[subject] ?? defaultPaper(subject)) } })),
    [subject]
  );

  const updatePaper = useCallback((patch: Partial<PaperDraft>) => editPaper((p) => ({ ...p, ...patch })), [editPaper]);

  const togglePaper = useCallback(
    (id: string) =>
      editPaper((p) => ({ ...p, ids: p.ids.includes(id) ? p.ids.filter((x) => x !== id) : [...p.ids, id] })),
    [editPaper]
  );

  const addToPaper = useCallback(
    (add: string[]) =>
      editPaper((p) => {
        const have = new Set(p.ids);
        return { ...p, ids: [...p.ids, ...add.filter((id) => !have.has(id))] };
      }),
    [editPaper]
  );

  const movePaper = useCallback(
    (from: number, to: number) =>
      editPaper((p) => {
        if (to < 0 || to >= p.ids.length) return p;
        const ids = p.ids.slice();
        const [x] = ids.splice(from, 1);
        ids.splice(to, 0, x);
        return { ...p, ids };
      }),
    [editPaper]
  );

  const clearPaper = useCallback(() => editPaper((p) => ({ ...p, ids: [] })), [editPaper]);

  const resetProgress = useCallback(
    () =>
      setState((s) => {
        const mine = (id: string) => subjectOf(id) === subject;
        return {
          ...s,
          progress: Object.fromEntries(Object.entries(s.progress).filter(([id]) => !mine(id))),
          log: s.log.filter((a) => !mine(a.id)),
        };
      }),
    [subject]
  );

  const clearAllProgress = useCallback(() => {
    cleared.current = true;
    setState((s) => ({ ...s, progress: {}, log: [] }));
  }, []);

  const value = useMemo<PracticeValue>(
    () => ({
      v: state.v,
      progress: state.progress,
      log: state.log,
      papers: state.papers,
      paper,
      lang,
      ready,
      recordAttempt,
      recordMarks,
      markDone,
      toggleBookmark,
      toggleDone,
      setLang,
      updatePaper,
      togglePaper,
      addToPaper,
      movePaper,
      clearPaper,
      resetProgress,
      clearAllProgress,
    }),
    [state, paper, lang, ready, recordAttempt, recordMarks, markDone, toggleBookmark, toggleDone, setLang, updatePaper, togglePaper, addToPaper, movePaper, clearPaper, resetProgress, clearAllProgress]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePractice() {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePractice must be used within a PracticeProvider");
  return v;
}
