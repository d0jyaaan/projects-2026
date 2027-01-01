import React, { useMemo } from "react";
import { SafeAreaView, StyleSheet, Text, View, FlatList, TouchableOpacity } from "react-native";
import { StatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { RootStackParamList } from "../navigation/types";
import { useNotifications } from "../context/NotificationContext";
import { AppNotification } from "../../services/notificationStorage";
import { loadHistory } from "../../services/historyStorage";
import { HoldButton } from "../components/motion";
import { withFontFamily, fontFamily } from "../theme/typography";

/** Rough, glanceable relative time -- exact enough for a notification
 * list without pulling in a date-formatting dependency. */
function relativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const minutes = Math.round(diffMs / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
}

export default function NotificationsScreen() {
  const { colors, isDark } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { notifications, markRead, markAllRead, clearAll } = useNotifications();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const handlePress = async (notification: AppNotification) => {
    markRead(notification.id);
    if (!notification.historyItemId) return;
    const history = await loadHistory();
    const item = history.find((h) => h.id === notification.historyItemId);
    if (item) navigation.navigate("Results", { item });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <View style={styles.headerRow}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Go back"
        >
          <Feather name="chevron-left" size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Notifications</Text>
        <TouchableOpacity
          onPress={markAllRead}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel="Mark all as read"
        >
          <Feather name="check-circle" size={20} color={colors.subtleText} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={notifications}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Feather name="bell" size={26} color={colors.subtleText} />
            </View>
            <Text style={styles.emptyTitle}>No notifications yet</Text>
            <Text style={styles.emptySubtext}>
              Submit an essay and we'll let you know here when it's marked.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.row, !item.read && { borderColor: colors.heroRing }]}
            activeOpacity={0.85}
            onPress={() => handlePress(item)}
            accessibilityRole="button"
            accessibilityLabel={`${item.title}. ${item.body}${item.read ? "" : ". Unread"}`}
          >
            {!item.read && <View style={[styles.unreadDot, { backgroundColor: colors.heroRing }]} />}
            <View style={styles.rowTextGroup}>
              <Text style={styles.rowTitle}>{item.title}</Text>
              <Text style={styles.rowBody}>{item.body}</Text>
              <Text style={styles.rowTime}>{relativeTime(item.createdAt)}</Text>
            </View>
          </TouchableOpacity>
        )}
        ListFooterComponent={
          notifications.length > 0 ? (
            <HoldButton
              style={styles.clearLink}
              onHold={clearAll}
              fill={colors.dangerBg}
              accessibilityLabel="Clear all notifications"
            >
              <Text style={styles.clearLinkText}>Hold to clear all</Text>
            </HoldButton>
          ) : null
        }
      />
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(withFontFamily({
    safeArea: {
      flex: 1,
      backgroundColor: colors.background,
    },
    headerRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 20,
      paddingTop: 20,
    },
    backButton: {
      padding: 4,
    },
    headerTitle: {
      fontSize: 14,
      letterSpacing: 0.4,
      color: colors.text,
      fontFamily: fontFamily.quicksand.bold,
    },
    list: {
      flexGrow: 1,
      padding: 20,
      gap: 12,
    },
    row: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 10,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 20,
      padding: 14,
    },
    unreadDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      marginTop: 5,
      flexShrink: 0,
    },
    rowTextGroup: {
      flex: 1,
      minWidth: 0,
    },
    rowTitle: {
      fontSize: 13.5,
      fontFamily: fontFamily.quicksand.bold,
      color: colors.text,
    },
    rowBody: {
      fontSize: 12.5,
      color: colors.subtleText,
      marginTop: 3,
      lineHeight: 18,
    },
    rowTime: {
      fontSize: 10.5,
      fontWeight: "700",
      color: colors.faintText,
      marginTop: 6,
    },
    clearLink: {
      alignItems: "center",
      paddingVertical: 14,
      borderRadius: 14,
    },
    clearLinkText: {
      fontSize: 12.5,
      fontFamily: fontFamily.quicksand.bold,
      color: colors.subtleText,
    },
    emptyState: {
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      paddingTop: 80,
      paddingHorizontal: 40,
    },
    emptyIcon: {
      width: 64,
      height: 64,
      borderRadius: 12,
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 6,
    },
    emptyTitle: {
      fontSize: 16,
      fontWeight: "600",
      color: colors.text,
      fontFamily: fontFamily.quicksand.semibold,
    },
    emptySubtext: {
      fontSize: 13.5,
      color: colors.subtleText,
      textAlign: "center",
      maxWidth: 240,
      lineHeight: 19,
    },
  }));
