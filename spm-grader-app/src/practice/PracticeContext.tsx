/** Practice state: per-question progress, topic skill, the attempt log,
 * and the paper being built. Stored on the device with AsyncStorage
 * (one key per user, so two accounts on one phone stay apart). Moves to
 * Supabase with the rest of the question bank later. */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { getQuestion, Lang } from "./bank";
import { Attempt, QProgress, schedule, START_RATING, updateSkill } from "./skill";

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
  skill: Record<string, number>;
  log: Attempt[];
  paper: PaperDraft;
}

const DEFAULT_PAPER: PaperDraft = {
  title: "Latihan Fizik",
  subtitle: "",
  ids: [],
  lang: "both",
  showSources: true,
  instructions: true,
};

const EMPTY: Stored = { v: 1, progress: {}, skill: {}, log: [], paper: DEFAULT_PAPER };
const MAX_LOG = 1000;

interface PracticeValue extends Stored {
  ready: boolean;
  /** The app language from Settings. */
  lang: Lang;
  recordAttempt: (id: string, choice: string, ms: number) => boolean;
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
  resetProgress: () => void;
}

const Ctx = createContext<PracticeValue | undefined>(undefined);

export function PracticeProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const key = `practice.v1.${user?.uid ?? "guest"}`;
  const [state, setState] = useState<Stored>(EMPTY);
  const [ready, setReady] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let alive = true;
    setReady(false);
    AsyncStorage.getItem(key)
      .then((raw) => {
        if (!alive) return;
        if (raw) {
          const { lang: _old, ...parsed } = JSON.parse(raw) as Stored & { lang?: string };
          setState({ ...EMPTY, ...parsed, paper: { ...DEFAULT_PAPER, ...parsed.paper } });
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

  const recordAttempt = useCallback((id: string, choice: string, ms: number) => {
    const q = getQuestion(id);
    if (!q || !q.answer) return false;
    const correct = choice === q.answer;
    const now = Date.now();
    setState((s) => {
      const prev = s.progress[id] ?? { attempts: 0, correct: 0 };
      const next: QProgress = {
        ...prev,
        attempts: prev.attempts + 1,
        correct: prev.correct + (correct ? 1 : 0),
        lastChoice: choice,
        lastCorrect: correct,
        lastAt: now,
        ...schedule(prev, correct, now),
      };
      const skill = { ...s.skill, [q.topic]: updateSkill(s.skill[q.topic] ?? START_RATING, q, correct) };
      const log = [...s.log, { id, topic: q.topic, choice, correct, at: now, ms }].slice(-MAX_LOG);
      return { ...s, progress: { ...s.progress, [id]: next }, skill, log };
    });
    return correct;
  }, []);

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

  const updatePaper = useCallback(
    (patch: Partial<PaperDraft>) => setState((s) => ({ ...s, paper: { ...s.paper, ...patch } })),
    []
  );

  const togglePaper = useCallback((id: string) => {
    setState((s) => {
      const ids = s.paper.ids.includes(id) ? s.paper.ids.filter((x) => x !== id) : [...s.paper.ids, id];
      return { ...s, paper: { ...s.paper, ids } };
    });
  }, []);

  const addToPaper = useCallback((add: string[]) => {
    setState((s) => {
      const have = new Set(s.paper.ids);
      return { ...s, paper: { ...s.paper, ids: [...s.paper.ids, ...add.filter((id) => !have.has(id))] } };
    });
  }, []);

  const movePaper = useCallback((from: number, to: number) => {
    setState((s) => {
      if (to < 0 || to >= s.paper.ids.length) return s;
      const ids = s.paper.ids.slice();
      const [x] = ids.splice(from, 1);
      ids.splice(to, 0, x);
      return { ...s, paper: { ...s.paper, ids } };
    });
  }, []);

  const clearPaper = useCallback(() => setState((s) => ({ ...s, paper: { ...s.paper, ids: [] } })), []);

  const resetProgress = useCallback(
    () => setState((s) => ({ ...s, progress: {}, skill: {}, log: [] })),
    []
  );

  const value = useMemo<PracticeValue>(
    () => ({
      ...state,
      lang,
      ready,
      recordAttempt,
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
    }),
    [state, lang, ready, recordAttempt, markDone, toggleBookmark, toggleDone, setLang, updatePaper, togglePaper, addToPaper, movePaper, clearPaper, resetProgress]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePractice() {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePractice must be used within a PracticeProvider");
  return v;
}
