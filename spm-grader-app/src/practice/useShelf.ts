/** The plants a student picked to display on their profile. Saved on the
 * device, per account. Names are kept with each pick, so the shelf
 * shows without loading every subject. */
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAuth } from "../context/AuthContext";
import { usePractice } from "./PracticeContext";
import { subjectLog } from "./practiceStats";
import { chapterMastery, chapterScores, Score } from "./skill";
import { SubjectId } from "./subjects";

export const SHELF_SIZE = 4;

export interface ShelfPlant {
  subject: SubjectId;
  id: string;
  en: string;
  ms: string;
}

const EMPTY: ShelfPlant[] = [];
const shelves = new Map<string, ShelfPlant[]>();
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((f) => f());
const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => {
    listeners.delete(f);
  };
};

export default function useShelf() {
  const { user } = useAuth();
  const { log } = usePractice();
  const key = `practice.shelf.v2.${user?.uid ?? "guest"}`;
  const [, setLoaded] = useState("");
  const saved = useSyncExternalStore(subscribe, () => shelves.get(key) ?? EMPTY, () => EMPTY);
  useEffect(() => {
    if (shelves.has(key)) return;
    AsyncStorage.getItem(key)
      .then((raw) => {
        if (!shelves.has(key)) shelves.set(key, raw ? (JSON.parse(raw) as ShelfPlant[]) : EMPTY);
        setLoaded(key);
        tell();
      })
      .catch(() => {});
  }, [key]);

  /** Each picked plant at its size today. */
  const plants = useMemo(() => {
    const scores = new Map<SubjectId, Map<string, Score>>();
    return saved.map((p) => {
      if (!scores.has(p.subject)) scores.set(p.subject, new Map(chapterScores(subjectLog(log, p.subject)).map((s) => [s.id, s])));
      return { ...p, growth: chapterMastery(scores.get(p.subject)!.get(p.id)) };
    });
  }, [saved, log]);

  const has = useCallback((p: Pick<ShelfPlant, "subject" | "id">) => saved.some((x) => x.subject === p.subject && x.id === p.id), [saved]);

  /** Puts a plant on the shelf, or takes it off. A full shelf drops the
   * plant that has been there longest. */
  const toggle = useCallback(
    (p: ShelfPlant) => {
      const rest = saved.filter((x) => x.subject !== p.subject || x.id !== p.id);
      const next = rest.length < saved.length ? rest : [...rest, p].slice(-SHELF_SIZE);
      shelves.set(key, next);
      tell();
      AsyncStorage.setItem(key, JSON.stringify(next)).catch(() => {});
    },
    [saved, key]
  );

  return { plants, has, toggle };
}
