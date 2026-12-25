/** The subjects Practice knows about. A subject opens up in the app once
 * its bank exists in Supabase (bank_versions), so adding one here is
 * safe before its questions are uploaded. */
export const SUBJECTS = [
  { id: "fizik", en: "Physics", ms: "Fizik", prefix: "FZ-" },
  { id: "kimia", en: "Chemistry", ms: "Kimia", prefix: "KM-" },
  { id: "biologi", en: "Biology", ms: "Biologi", prefix: "BI-" },
  { id: "matematik-tambahan", en: "Add Maths", ms: "Matematik Tambahan", prefix: "AM-" },
] as const;

export type SubjectId = (typeof SUBJECTS)[number]["id"];

export function isSubjectId(x: unknown): x is SubjectId {
  return SUBJECTS.some((s) => s.id === x);
}

export function subjectName(id: SubjectId, lang: "ms" | "en"): string {
  const s = SUBJECTS.find((x) => x.id === id) ?? SUBJECTS[0];
  return lang === "ms" ? s.ms : s.en;
}

/** Question ids carry their subject ("KM-000012"), so progress can be
 * split by subject without loading that subject's bank. */
export function subjectOf(questionId: string): SubjectId | undefined {
  return SUBJECTS.find((s) => questionId.startsWith(s.prefix))?.id;
}
