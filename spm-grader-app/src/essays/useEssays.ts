import { useCallback, useEffect, useState } from "react";
import { useIsFocused } from "@react-navigation/native";
import { HistoryItem, loadHistory } from "../../services/historyStorage";
import { useNotifications } from "../context/NotificationContext";

/** Marked essays, newest first. Reloads when the screen comes into view
 * and when an essay finishes marking. */
export function useEssays(): { items: HistoryItem[]; loaded: boolean; reload: () => Promise<void> } {
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const { pendingJobs } = useNotifications();
  const focused = useIsFocused();
  const reload = useCallback(async () => {
    setItems(await loadHistory());
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (focused) reload();
  }, [focused, pendingJobs.length, reload]);
  return { items, loaded, reload };
}
