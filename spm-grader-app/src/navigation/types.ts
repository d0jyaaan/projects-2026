import { HistoryItem } from "../../services/historyStorage";
import type { QuestionFilter } from "../practice/filters";
import type { Subject } from "../types";
import type { SubjectId } from "../practice/subjects";

export type RootStackParamList = {
  MainTabs: undefined;
  Results: { item: HistoryItem };
  EssaySubject: { subject: Subject };
  MarkEssay: { subject: Subject; section?: string };
  Senarai: { subject?: Subject } | undefined;
  Notifications: undefined;
  Upgrade: undefined;
  PracticeSubject: { subject: SubjectId };
  QuestionBrowser: { filter?: Partial<QuestionFilter>; title?: string } | undefined;
  Question: { ids: string[]; index: number; mode: "drill" | "browse"; title?: string };
  PaperBuilder: undefined;
  ExamPaper: undefined;
  PracticeProgress: undefined;
  WeakTopics: undefined;
  Profile: undefined;
};
