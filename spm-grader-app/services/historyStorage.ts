import AsyncStorage from "@react-native-async-storage/async-storage";
import { GradingResult, GradingResultEnglish } from "./gradingApi";
import { Subject } from "../src/types";

const STORAGE_KEY = "spm-grader:history";

export interface HistoryItem {
  id: string;
  createdAt: string;
  // Optional because essays graded before the subject toggle existed are
  // still sitting in AsyncStorage without it -- always present on new
  // items. Use itemSubject() from historyStats for the fallback-to-"bm"
  // read, rather than accessing this directly.
  subject?: Subject;
  questionText: string;
  essayText: string;
  result: GradingResult | GradingResultEnglish;
}

export async function loadHistory(): Promise<HistoryItem[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function addHistoryItem(
  item: Omit<HistoryItem, "id" | "createdAt">
): Promise<HistoryItem> {
  const history = await loadHistory();
  const newItem: HistoryItem = {
    ...item,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    createdAt: new Date().toISOString(),
  };
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([newItem, ...history]));
  return newItem;
}

export async function deleteHistoryItem(id: string): Promise<void> {
  const history = await loadHistory();
  await AsyncStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(history.filter((item) => item.id !== id))
  );
}

export async function clearHistory(): Promise<void> {
  await AsyncStorage.removeItem(STORAGE_KEY);
}
