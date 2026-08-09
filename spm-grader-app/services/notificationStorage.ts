import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEY = "spm-grader:notifications";

export interface AppNotification {
  id: string;
  createdAt: string;
  title: string;
  body: string;
  read: boolean;
  // Present when the notification is about a graded essay, so tapping it
  // can jump straight to that essay's Results screen.
  historyItemId?: string;
}

export async function loadNotifications(): Promise<AppNotification[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveNotifications(notifications: AppNotification[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(notifications));
}
