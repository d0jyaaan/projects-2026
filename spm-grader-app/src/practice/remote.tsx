/** Loads the question bank from Supabase and keeps a copy on the device.
 *
 * Start-up:
 *   1. If a cached copy exists, use it straight away (works offline).
 *   2. Ask Supabase for the bank version (one tiny row).
 *   3. If it differs from the cache, download the bank, save it and swap
 *      it in. Screens re-render through useBank().
 *
 * So a new paper synced from the PC shows up the next time the app opens
 * (or right away on a first launch), with no app update. */
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { ActivityIndicator, Text, TouchableOpacity, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { selectAll } from "../lib/supabase";
import { useTheme } from "../context/ThemeContext";
import { fontFamily } from "../theme/typography";
import { BankData, Paper, Question, setBank, Tag, TagEdge } from "./bank";

const SUBJECT = "fizik";
const CACHE_KEY = `qbank.v1.${SUBJECT}`;

interface Cached extends BankData {
  version: number;
}

interface QuestionRow extends Omit<Question, "source"> {
  paper_id: string;
  year: number;
  number: string;
  page: number;
}

function toQuestion(r: QuestionRow): Question {
  const { paper_id, year, number, page, ...rest } = r;
  return { ...rest, source: { paper: paper_id, year, number, page } } as Question;
}

async function remoteVersion(): Promise<number | null> {
  const rows = await selectAll<{ version: number }>("bank_versions", `select=version&subject=eq.${SUBJECT}`);
  return rows[0]?.version ?? null;
}

async function download(version: number): Promise<Cached> {
  const s = `subject=eq.${SUBJECT}`;
  const [questions, tags, edges, papers] = await Promise.all([
    selectAll<QuestionRow>("questions", `select=*&${s}&order=id`),
    // position = order in the tag file, which is syllabus order.
    selectAll<Tag>("tags", `select=id,name,kind,form,aliases&${s}&order=position`),
    selectAll<{ from_tag: string; to_tag: string; type: TagEdge["type"] }>("tag_edges", `select=from_tag,to_tag,type&${s}`),
    selectAll<Paper>("papers", `select=*&${s}&order=paper_id`),
  ]);
  return {
    version,
    questions: questions.map(toQuestion),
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
