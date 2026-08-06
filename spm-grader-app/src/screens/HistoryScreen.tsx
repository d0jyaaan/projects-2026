import React, { useCallback, useState } from "react";
import {
  SafeAreaView,
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  Alert,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { RootStackParamList } from "../navigation/types";
import { HistoryItem, loadHistory, deleteHistoryItem } from "../../services/historyStorage";
import { withFontFamily } from "../theme/typography";

export default function HistoryScreen() {
  const { colors, isDark } = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [items, setItems] = useState<HistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refresh = useCallback(() => {
    setIsLoading(true);
    loadHistory()
      .then(setItems)
      .finally(() => setIsLoading(false));
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh])
  );

  const handleDelete = (id: string) => {
    Alert.alert("Delete this essay?", "This can't be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteHistoryItem(id);
          refresh();
        },
      },
    ]);
  };

  const styles = createStyles(colors);

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style={isDark ? "light" : "dark"} />
      <View style={styles.header}>
        <Text style={styles.eyebrow}>Past work</Text>
        <Text style={styles.title}>History</Text>
        <Text style={styles.subtitle}>Every essay you've graded, in one place.</Text>
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIcon}>
                <Feather name="clock" size={26} color={colors.subtleText} />
              </View>
              <Text style={styles.emptyTitle}>Nothing graded yet</Text>
              <Text style={styles.emptySubtext}>
                Once you grade an essay, it'll show up here so you can look back on it.
              </Text>
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.row}
            activeOpacity={0.85}
            onPress={() => navigation.navigate("Results", { item })}
          >
            <View style={styles.rowTextGroup}>
              <Text style={styles.rowTitle} numberOfLines={2}>
                {item.questionText}
              </Text>
              <Text style={styles.rowScore}>
                {item.result.pemarkahan.markah_akhir}/{item.result.pemarkahan.markah_penuh} —{" "}
                {item.result.pemarkahan.band_prestasi}
              </Text>
              <Text style={styles.rowDate}>{new Date(item.createdAt).toLocaleString()}</Text>
            </View>
            <TouchableOpacity
              onPress={() => handleDelete(item.id)}
              style={styles.deleteButton}
              hitSlop={10}
            >
              <Feather name="trash-2" size={18} color={colors.danger} />
            </TouchableOpacity>
          </TouchableOpacity>
        )}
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
    header: {
      paddingHorizontal: 20,
      paddingTop: 20,
    },
    eyebrow: {
      fontSize: 12,
      fontWeight: "600",
      letterSpacing: 0.6,
      textTransform: "uppercase",
      color: colors.gradB,
      marginBottom: 6,
    },
    title: {
      fontSize: 28,
      fontWeight: "800",
      color: colors.text,
      marginBottom: 8,
      letterSpacing: -0.3,
    },
    subtitle: {
      fontSize: 14,
      color: colors.subtleText,
      marginBottom: 10,
    },
    list: {
      flexGrow: 1,
      padding: 20,
      paddingTop: 6,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      backgroundColor: colors.surface,
      borderRadius: 18,
      padding: 16,
      borderWidth: 1.5,
      borderColor: colors.border,
      marginBottom: 12,
    },
    rowTextGroup: {
      flex: 1,
      marginRight: 12,
    },
    rowTitle: {
      fontSize: 14.5,
      fontWeight: "700",
      color: colors.text,
      lineHeight: 19,
    },
    rowScore: {
      fontSize: 13,
      fontWeight: "600",
      color: colors.gradB,
      marginTop: 4,
    },
    rowDate: {
      fontSize: 12,
      color: colors.subtleText,
      marginTop: 2,
    },
    deleteButton: {
      padding: 6,
    },
    emptyState: {
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      paddingTop: 80,
    },
    emptyIcon: {
      width: 64,
      height: 64,
      borderRadius: 20,
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 6,
    },
    emptyTitle: {
      fontSize: 17,
      fontWeight: "700",
      color: colors.text,
    },
    emptySubtext: {
      fontSize: 13.5,
      color: colors.subtleText,
      textAlign: "center",
      maxWidth: 240,
      lineHeight: 19,
    },
  }));
