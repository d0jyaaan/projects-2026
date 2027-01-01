/** The "Study animations" setting: movement and pop-ups while answering
 * practice questions. Saved on the device; on until turned off. */
import { useSyncExternalStore } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import useReducedMotion from "./useReducedMotion";

const KEY = "app.studyMotion.v1";
let on = true;
/** Changed by hand, so a slow read must not put the old value back. */
let chosen = false;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((f) => f());

// Read as the app starts, so it is known before anything can move.
AsyncStorage.getItem(KEY)
  .then((v) => {
    if (v === "off" && !chosen) {
      on = false;
      tell();
    }
  })
  .catch(() => {});

function subscribe(f: () => void) {
  listeners.add(f);
  return () => {
    listeners.delete(f);
  };
}

function setOn(next: boolean) {
  chosen = true;
  on = next;
  tell();
  AsyncStorage.setItem(KEY, next ? "on" : "off").catch(() => {});
}

export default function useStudyMotion(): { on: boolean; setOn: (next: boolean) => void } {
  return { on: useSyncExternalStore(subscribe, () => on, () => on), setOn };
}

/** No movement: the phone asks for less, or Study animations is off. */
export function useStill(): boolean {
  const reduced = useReducedMotion();
  return !useStudyMotion().on || reduced;
}
