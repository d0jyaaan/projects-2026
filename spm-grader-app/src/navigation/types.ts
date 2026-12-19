import { HistoryItem } from "../../services/historyStorage";
import type { QuestionFilter } from "../practice/filters";

export type RootStackParamList = {
  MainTabs: undefined;
  Results: { item: HistoryItem };
  Senarai: undefined;
  Notifications: undefined;
  Upgrade: undefined;
  QuestionBrowser: { filter?: Partial<QuestionFilter>; title?: string } | undefined;
  Question: { ids: string[]; index: number; mode: "drill" | "browse"; title?: string };
  PaperBuilder: undefined;
  PracticeProgress: undefined;
};
