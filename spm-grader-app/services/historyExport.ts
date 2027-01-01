import { Platform } from "react-native";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { HistoryItem } from "./historyStorage";
import { SUBJECTS, subjectOf } from "../src/practice/subjects";
import { Attempt, QProgress } from "../src/practice/skill";

const iso = (ms?: number) => (ms == null ? undefined : new Date(ms).toISOString());

export function hasPracticeHistory(progress: Record<string, QProgress>, log: Attempt[]): boolean {
  return log.length > 0 || Object.values(progress).some((p) => p.attempts > 0 || p.done || p.bookmarked);
}

/** The student's own essays and practice, with practice split by subject.
 * Subjects with no practice are left out. */
export function buildHistoryExport(essays: HistoryItem[], progress: Record<string, QProgress>, log: Attempt[]) {
  const practice: Record<string, unknown> = {};
  for (const s of SUBJECTS) {
    const questions = Object.entries(progress)
      .filter(([id, p]) => subjectOf(id) === s.id && (p.attempts > 0 || p.done || p.bookmarked))
      .map(([id, p]) => ({
        id,
        attempts: p.attempts,
        correct: p.correct,
        lastChoice: p.lastChoice,
        lastMarks: p.lastMarks,
        lastAnsweredAt: iso(p.lastAt),
        done: !!p.done,
        doneAt: iso(p.doneAt),
        bookmarked: !!p.bookmarked,
      }));
    const answers = log
      .filter((a) => subjectOf(a.id) === s.id)
      .map((a) => ({ id: a.id, topic: a.topic, choice: a.choice, correct: a.correct, score: a.score, at: iso(a.at), ms: a.ms }));
    if (questions.length || answers.length) practice[s.en] = { questions, answers };
  }
  return { exportedAt: new Date().toISOString(), essays, practice };
}

/** Shares the export as a .json file (a download on web). A file rather
 * than share text, because Android refuses very long text. */
export async function shareHistoryExport(data: unknown): Promise<void> {
  const name = `spm-history-${new Date().toISOString().slice(0, 10)}.json`;
  const json = JSON.stringify(data, null, 2);
  if (Platform.OS === "web") {
    const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(json);
  await Sharing.shareAsync(file.uri, { mimeType: "application/json", UTI: "public.json", dialogTitle: "Export history" });
}
