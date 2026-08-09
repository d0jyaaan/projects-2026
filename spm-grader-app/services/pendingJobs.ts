import AsyncStorage from "@react-native-async-storage/async-storage";
import { Subject } from "../src/types";

const STORAGE_KEY = "spm-grader:pendingJobs";

/** A grading job that's been started on the server but hasn't resolved
 * yet. Persisted so it survives navigating away, backgrounding, or fully
 * quitting and reopening the app -- NotificationContext resumes polling
 * every job it finds here on launch. */
export interface PendingJob {
  jobId: string;
  subject: Subject;
  questionText: string;
  essayText: string;
  submittedAt: string;
}

export async function loadPendingJobs(): Promise<PendingJob[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function addPendingJob(job: PendingJob): Promise<void> {
  const jobs = await loadPendingJobs();
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([job, ...jobs]));
}

export async function removePendingJob(jobId: string): Promise<void> {
  const jobs = await loadPendingJobs();
  await AsyncStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(jobs.filter((job) => job.jobId !== jobId))
  );
}
