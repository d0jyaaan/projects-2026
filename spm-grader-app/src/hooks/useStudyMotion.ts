/** The "Study animations" setting: movement and pop-ups while answering
 * practice questions. Saved on the device; on until turned off. */
import { useSyncExternalStore } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import useReducedMotion from "./useReducedMotion";

const KEY = "app.studyMotion.v1";
let on = true;
let loaded = false;
/** Changed by hand, so a slow first read must not put the old value back. */
let chosen = false;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((f) => f());

function subscribe(f: () => void) {
  listeners.add(f);
  if (!loaded) {
    loaded = true;
    AsyncStorage.getItem(KEY)
      .then((v) => {
        if (v === "off" && !chosen) {
          on = false;
          tell();
        }
      })
      .catch(() => {});
  }
  return () => {
    listeners.delete(f);
  };
}

function setOn(next: boolean) {
  loaded = true;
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
