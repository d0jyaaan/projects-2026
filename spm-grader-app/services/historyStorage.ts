import AsyncStorage from "@react-native-async-storage/async-storage";
import { GradingResult } from "./gradingApi";

const STORAGE_KEY = "spm-grader:history";

export interface HistoryItem {
  id: string;
  createdAt: string;
  questionText: string;
  essayText: string;
  result: GradingResult;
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
