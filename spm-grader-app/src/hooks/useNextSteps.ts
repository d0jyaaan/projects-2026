/** The few most useful things to do next, from work already in the app. */
import { useMemo } from "react";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { HistoryItem } from "../../services/historyStorage";
import { useNotifications } from "../context/NotificationContext";
import { RootStackParamList } from "../navigation/types";
import { usePractice } from "../practice/PracticeContext";
import { chapterScores, subjectLog } from "../practice/practiceStats";
import { useBank, useTopicName } from "../practice/remote";
import { dueIds } from "../practice/skill";
import { BookId } from "../practice/SubjectArt";
import { SubjectId, subjectName, subjectOf, SUBJECTS } from "../practice/subjects";

export interface NextStep {
  id: string;
  subject: BookId;
  icon: keyof typeof Feather.glyphMap;
  text: string;
  onPress: () => void;
}

const MAX_STEPS = 3;
/** A chapter counts as weak from this many answers, below this score. */
const WEAK_MIN_ANSWERS = 3;
const WEAK_BELOW = 70;

export default function useNextSteps(essays: HistoryItem[]): NextStep[] {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { pendingJobs } = useNotifications();
  const { progress, log, papers, lang } = usePractice();
  const { subject: loadedSubject, ready, switching, setSubject, counts } = useBank();
  const t = (en: string, ms: string) => (lang === "ms" ? ms : en);

  const weak = useMemo(() => {
    let found: { subject: SubjectId; topic: string; percent: number } | null = null;
    for (const s of SUBJECTS) {
      const c = chapterScores(subjectLog(log, s.id)).find((x) => x.n >= WEAK_MIN_ANSWERS);
      if (c && c.percent < WEAK_BELOW && (!found || c.percent < found.percent)) found = { subject: s.id, topic: c.topic, percent: c.percent };
    }
    return found;
  }, [log]);
  const topicName = useTopicName(weak?.subject ?? loadedSubject, lang);

  /** Opens a screen that needs this subject's questions in memory; if they
   * aren't yet, the subject page loads them and offers the same action. */
  const open = (subject: SubjectId, go: () => void) => {
    if (ready && !switching && loadedSubject === subject) return go();
    setSubject(subject);
    navigation.navigate("PracticeSubject", { subject });
  };

  const steps: NextStep[] = [];
  if (pendingJobs.length) {
    const n = pendingJobs.length;
    steps.push({
      id: "marking",
      subject: pendingJobs[0].subject,
      icon: "clock",
      text: t(`Marking ${n} ${n === 1 ? "essay" : "essays"}`, `Sedang menilai ${n} esei`),
      onPress: () => navigation.navigate("EssaySubject", { subject: pendingJobs[0].subject }),
    });
  }

  const due = dueIds(progress, Date.now());
  for (const s of SUBJECTS) {
    const ids = due.filter((id) => subjectOf(id) === s.id);
    if (!ids.length) continue;
    const name = subjectName(s.id, lang);
    steps.push({
      id: `due-${s.id}`,
      subject: s.id,
      icon: "rotate-ccw",
      text: t(`Review ${ids.length} missed ${name} ${ids.length === 1 ? "question" : "questions"}`, `Ulang kaji ${ids.length} soalan ${name} yang salah`),
      onPress: () => open(s.id, () => navigation.navigate("Question", { ids, index: 0, mode: "drill", title: t("Review", "Ulang kaji") })),
    });
  }

  for (const s of SUBJECTS) {
    const n = papers[s.id]?.ids.length ?? 0;
    if (!n) continue;
    const name = subjectName(s.id, lang);
    steps.push({
      id: `paper-${s.id}`,
      subject: s.id,
      icon: "file-text",
      text: t(`Finish your ${name} paper, ${n} ${n === 1 ? "question" : "questions"}`, `Siapkan kertas ${name}, ${n} soalan`),
      onPress: () => open(s.id, () => navigation.navigate("PaperBuilder")),
    });
  }

  const weakName = weak && topicName(weak.topic);
  if (weak && weakName) {
    steps.push({
      id: "weak",
      subject: weak.subject,
      icon: "trending-up",
      text: t(`Practise ${weakName}, ${weak.percent}% correct so far`, `Latih ${weakName}, ${weak.percent}% betul setakat ini`),
      onPress: () => open(weak.subject, () => navigation.navigate("QuestionBrowser", { filter: { chapters: [weak.topic] }, title: weakName })),
    });
  }

  const first = SUBJECTS.find((s) => s.id in counts);
  if (!log.length && first) {
    const name = subjectName(first.id, lang);
    steps.push({
      id: "first-questions",
      subject: first.id,
      icon: "book-open",
      text: t(`Try some ${name} questions`, `Cuba soalan ${name}`),
      onPress: () => {
        setSubject(first.id);
        navigation.navigate("PracticeSubject", { subject: first.id });
      },
    });
  }
  if (!essays.length && !pendingJobs.length) {
    steps.push({
      id: "first-essay",
      subject: "english",
      icon: "edit-2",
      text: t("Get your first essay marked", "Dapatkan esei pertama anda dinilai"),
      onPress: () => navigation.navigate("MarkEssay", { subject: "english" }),
    });
  }
  return steps.slice(0, MAX_STEPS);
}
