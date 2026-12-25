import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";
import { addHistoryItem, HistoryItem } from "../../services/historyStorage";
import { getGradingJobStatus } from "../../services/gradingApi";
import { essayTitle } from "../utils/text";
import {
  AppNotification,
  loadNotifications,
  saveNotifications,
} from "../../services/notificationStorage";
import {
  addPendingJob as persistPendingJob,
  loadPendingJobs,
  PendingJob,
  removePendingJob,
} from "../../services/pendingJobs";

// Grading takes long enough that the app can be backgrounded or fully
// closed before it finishes. Rather than blocking the submit screen on a
// single HTTP call, a job is started server-side (see gradingApi.ts) and
// this provider polls for the result independently of whatever screen is
// on top -- on an interval while the app is open, and immediately again
// whenever the app comes back to the foreground (including after being
// force-quit and relaunched), so nothing gets lost even if the interval
// never got a chance to fire.
const POLL_INTERVAL_MS = 8000;

const NOTIFY_COPY = {
  bm: {
    doneTitle: "Esei dinilai!",
    doneBody: (title: string) => `${title} sudah siap dinilai. Ketik untuk lihat keputusan.`,
    errorTitle: "Penilaian gagal",
  },
  english: {
    doneTitle: "Essay marked!",
    doneBody: (title: string) => `${title} is ready to view. Tap to see your results.`,
    errorTitle: "Marking failed",
  },
} as const;

interface NotificationContextValue {
  notifications: AppNotification[];
  unreadCount: number;
  /** Essays being marked now, newest first. */
  pendingJobs: PendingJob[];
  markRead: (id: string) => void;
  markAllRead: () => void;
  clearAll: () => void;
  submitGradingJob: (job: PendingJob) => Promise<void>;
}

const NotificationContext = createContext<NotificationContextValue | undefined>(undefined);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [pendingJobs, setPendingJobs] = useState<PendingJob[]>([]);
  const isPollingRef = useRef(false);

  useEffect(() => {
    loadNotifications().then(setNotifications);
    loadPendingJobs().then(setPendingJobs);
  }, []);

  const pushNotification = useCallback((notification: Omit<AppNotification, "id" | "createdAt" | "read">) => {
    setNotifications((prev) => {
      const next: AppNotification[] = [
        {
          ...notification,
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
          createdAt: new Date().toISOString(),
          read: false,
        },
        ...prev,
      ];
      saveNotifications(next);
      return next;
    });
  }, []);

  const pollPendingJobs = useCallback(async () => {
    if (isPollingRef.current) return;
    const jobs = await loadPendingJobs();
    if (jobs.length === 0) return;
    isPollingRef.current = true;
    try {
      for (const job of jobs) {
        let outcome;
        try {
          outcome = await getGradingJobStatus(job.jobId);
        } catch {
          // Network hiccup or a job the server no longer knows about --
          // leave it pending and retry on the next poll rather than
          // dropping it after a single failed check.
          continue;
        }

        if (outcome.status === "pending") continue;

        await removePendingJob(job.jobId);

        if (outcome.status === "done") {
          const item: HistoryItem = await addHistoryItem({
            subject: job.subject,
            questionText: job.questionText,
            essayText: job.essayText,
            result: outcome.result,
          });
          const copy = NOTIFY_COPY[job.subject];
          pushNotification({
            title: copy.doneTitle,
            body: copy.doneBody(essayTitle(item)),
            historyItemId: item.id,
          });
        } else {
          const copy = NOTIFY_COPY[job.subject];
          pushNotification({ title: copy.errorTitle, body: outcome.error });
        }
      }
    } finally {
      isPollingRef.current = false;
      loadPendingJobs().then(setPendingJobs);
    }
  }, [pushNotification]);

  useEffect(() => {
    pollPendingJobs();
    const interval = setInterval(pollPendingJobs, POLL_INTERVAL_MS);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") pollPendingJobs();
    });
    return () => {
      clearInterval(interval);
      subscription.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pollPendingJobs]);

  const submitGradingJob = useCallback(async (job: PendingJob) => {
    await persistPendingJob(job);
    setPendingJobs((prev) => [job, ...prev]);
    pollPendingJobs();
  }, [pollPendingJobs]);

  const markRead = useCallback((id: string) => {
    setNotifications((prev) => {
      const next = prev.map((n) => (n.id === id ? { ...n, read: true } : n));
      saveNotifications(next);
      return next;
    });
  }, []);

  const markAllRead = useCallback(() => {
    setNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, read: true }));
      saveNotifications(next);
      return next;
    });
  }, []);

  const clearAll = useCallback(() => {
    setNotifications([]);
    saveNotifications([]);
  }, []);

  const value = useMemo<NotificationContextValue>(
    () => ({
      notifications,
      unreadCount: notifications.filter((n) => !n.read).length,
      pendingJobs,
      markRead,
      markAllRead,
      clearAll,
      submitGradingJob,
    }),
    [notifications, pendingJobs, markRead, markAllRead, clearAll, submitGradingJob]
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}

export function useNotifications() {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error("useNotifications must be used within a NotificationProvider");
  }
  return ctx;
}
