/** The app language, picked once in Settings. Question text, topic names
 * and the Practice labels all follow it. Stored on the device. */
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export type AppLang = "en" | "ms";
const KEY = "app.lang.v1";

interface LanguageValue {
  lang: AppLang;
  setLang: (l: AppLang) => void;
  /** Picks the string for the current language. */
  t: (en: string, ms: string) => string;
}

const Ctx = createContext<LanguageValue>({ lang: "en", setLang: () => {}, t: (en) => en });

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<AppLang>("en");
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((v) => {
        if (v === "en" || v === "ms") setLangState(v);
      })
      .catch(() => {});
  }, []);
  const setLang = useCallback((l: AppLang) => {
    setLangState(l);
    AsyncStorage.setItem(KEY, l).catch(() => {});
  }, []);
  const t = useCallback((en: string, ms: string) => (lang === "ms" ? ms : en), [lang]);
  return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>;
}

export function useLanguage(): LanguageValue {
  return useContext(Ctx);
}
