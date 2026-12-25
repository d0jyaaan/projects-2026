/** Practice state: per-question progress, topic skill, the attempt log,
 * and the paper being built. Stored on the device with AsyncStorage
 * (one key per user, so two accounts on one phone stay apart). Moves to
 * Supabase with the rest of the question bank later. */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import { getQuestion, Lang } from "./bank";
import { useBank } from "./remote";
import { SubjectId, subjectName, subjectOf } from "./subjects";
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

const EMPTY: Stored = { v: 1, progress: {}, skill: {}, log: [], papers: {} };
const MAX_LOG = 1000;

interface PracticeValue extends Stored {
  ready: boolean;
  /** The current subject's paper. */
  paper: PaperDraft;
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
  /** Clears the current subject's answers and printed marks. */
  resetProgress: () => void;
}

const Ctx = createContext<PracticeValue | undefined>(undefined);

export function PracticeProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const { subject } = useBank();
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
          const { lang: _old, paper: single, ...parsed } = JSON.parse(raw) as Stored & { lang?: string; paper?: PaperDraft };
          // Older versions kept a single draft for all subjects.
          const owner = subjectOf(single?.ids[0] ?? "") ?? "fizik";
          const papers =
            parsed.papers ?? (single ? { [owner]: { ...defaultPaper(owner), ...single, ids: single.ids.filter((id) => subjectOf(id) === owner) } } : {});
          setState({ ...EMPTY, ...parsed, papers });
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
        const topics = new Set(s.log.filter((a) => mine(a.id)).map((a) => a.topic));
        for (const id of Object.keys(s.progress)) {
          const q = mine(id) ? getQuestion(id) : undefined;
          if (q) topics.add(q.topic);
        }
        return {
          ...s,
          progress: Object.fromEntries(Object.entries(s.progress).filter(([id]) => !mine(id))),
          skill: Object.fromEntries(Object.entries(s.skill).filter(([topic]) => !topics.has(topic))),
          log: s.log.filter((a) => !mine(a.id)),
        };
      }),
    [subject]
  );

  const value = useMemo<PracticeValue>(
    () => ({
      v: state.v,
      progress: state.progress,
      skill: state.skill,
      log: state.log,
      papers: state.papers,
      paper,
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
    [state, paper, lang, ready, recordAttempt, markDone, toggleBookmark, toggleDone, setLang, updatePaper, togglePaper, addToPaper, movePaper, clearPaper, resetProgress]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePractice() {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePractice must be used within a PracticeProvider");
  return v;
}
