import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import { Modal, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme, ThemeColors } from "./ThemeContext";
import { HoldButton } from "../components/motion";
import { withFontFamily, fontFamily } from "../theme/typography";

// Drop-in themed replacement for the native Alert.alert -- same
// (title, message, buttons) shape so call sites barely change, but
// rendered as an in-app modal matching the rest of the app's look
// (rounded surface card, tinted icon badge, watermark glyph -- the same
// treatment as the Home hero/stat card decorations) instead of the
// generic OS dialog.

export type AppAlertTone = "info" | "success" | "error" | "destructive";

export interface AppAlertButton {
  text: string;
  style?: "default" | "cancel" | "destructive";
  onPress?: () => void;
  /** Has to be held down, for buttons that delete something for good. */
  hold?: boolean;
}

interface AppAlertOptions {
  title: string;
  message?: string;
  buttons: AppAlertButton[];
  tone: AppAlertTone;
}

interface AppAlertContextValue {
  showAlert: (title: string, message?: string, buttons?: AppAlertButton[], tone?: AppAlertTone) => void;
}

const AppAlertContext = createContext<AppAlertContextValue | undefined>(undefined);

function toneIcon(tone: AppAlertTone): keyof typeof Feather.glyphMap {
  switch (tone) {
    case "success":
      return "check";
    case "error":
      return "alert-circle";
    case "destructive":
      return "trash-2";
    case "info":
      return "info";
  }
}

function toneColors(tone: AppAlertTone, colors: ThemeColors): { bg: string; ring: string; deep: string } {
  switch (tone) {
    case "success":
      return { bg: colors.mintBg, ring: colors.mintRing, deep: colors.mintDeep };
    case "error":
    case "destructive":
      return { bg: colors.dangerBg, ring: colors.dangerRing, deep: colors.dangerDeep };
    case "info":
      return { bg: colors.lavBg, ring: colors.lavRing, deep: colors.lavDeep };
  }
}

export function AppAlertProvider({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [options, setOptions] = useState<AppAlertOptions | null>(null);

  const showAlert = useCallback(
    (title: string, message?: string, buttons?: AppAlertButton[], tone?: AppAlertTone) => {
      const resolvedButtons = buttons && buttons.length > 0 ? buttons : [{ text: "OK" }];
      const resolvedTone = tone ?? (resolvedButtons.some((b) => b.style === "destructive") ? "destructive" : "info");
      setOptions({ title, message, buttons: resolvedButtons, tone: resolvedTone });
    },
    []
  );

  const handlePress = (button: AppAlertButton) => {
    setOptions(null);
    button.onPress?.();
  };

  const value = useMemo<AppAlertContextValue>(() => ({ showAlert }), [showAlert]);
  const tint = options ? toneColors(options.tone, colors) : null;

  return (
    <AppAlertContext.Provider value={value}>
      {children}
      {options && tint && (
        <Modal visible transparent animationType="fade" onRequestClose={() => setOptions(null)}>
          <View style={styles.overlay}>
            <View style={styles.card}>
              <View style={[styles.watermark, { opacity: 0.13 }]}>
                <Feather name={toneIcon(options.tone)} size={96} color={tint.ring} />
              </View>
              <View style={[styles.icon, { backgroundColor: tint.bg }]}>
                <Feather name={toneIcon(options.tone)} size={21} color={tint.deep} />
              </View>
              <Text style={styles.title}>{options.title}</Text>
              {options.message ? <Text style={styles.message}>{options.message}</Text> : null}
              <View style={styles.btnRow}>
                {options.buttons.map((button, i) => {
                  const isDestructive = button.style === "destructive";
                  const isCancel = button.style === "cancel";
                  if (button.hold) {
                    return (
                      <HoldButton
                        key={i}
                        style={[styles.btn, { flex: 1.6, backgroundColor: colors.dangerBg }]}
                        fill={`${colors.dangerRing}99`}
                        onHold={() => handlePress(button)}
                        accessibilityLabel={button.text}
                      >
                        <Text style={[styles.btnText, { color: colors.dangerDeep }]}>{button.text}</Text>
                      </HoldButton>
                    );
                  }
                  return (
                    <TouchableOpacity
                      key={i}
                      style={[
                        styles.btn,
                        isCancel && { backgroundColor: colors.panel },
                        isDestructive && { backgroundColor: colors.dangerRing, shadowColor: colors.dangerRing },
                        !isCancel && !isDestructive && { backgroundColor: colors.heroRing, shadowColor: colors.heroRing },
                      ]}
                      onPress={() => handlePress(button)}
                      activeOpacity={0.85}
                      accessibilityRole="button"
                    >
                      <Text
                        style={[
                          styles.btnText,
                          { color: isCancel ? colors.text : "#fff" },
                        ]}
                      >
                        {button.text}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </View>
        </Modal>
      )}
    </AppAlertContext.Provider>
  );
}

export function useAppAlert() {
  const ctx = useContext(AppAlertContext);
  if (!ctx) {
    throw new Error("useAppAlert must be used within an AppAlertProvider");
  }
  return ctx;
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(withFontFamily({
    overlay: {
      flex: 1,
      backgroundColor: "rgba(20, 26, 18, 0.55)",
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 40,
      paddingHorizontal: 20,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: 26,
      paddingTop: 24,
      paddingBottom: 20,
      paddingHorizontal: 20,
      width: "100%",
      maxWidth: 300,
      overflow: "hidden",
      position: "relative",
      alignItems: "center",
    },
    watermark: {
      position: "absolute",
      top: -20,
      right: -22,
    },
    icon: {
      width: 46,
      height: 46,
      borderRadius: 16,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 13,
    },
    title: {
      fontSize: 16.5,
      fontFamily: fontFamily.quicksand.bold,
      color: colors.text,
      textAlign: "center",
      marginBottom: 6,
    },
    message: {
      fontSize: 12.5,
      color: colors.subtleText,
      textAlign: "center",
      lineHeight: 19,
      marginBottom: 19,
    },
    btnRow: {
      flexDirection: "row",
      gap: 8,
      width: "100%",
    },
    btn: {
      flex: 1,
      paddingVertical: 12,
      borderRadius: 14,
      alignItems: "center",
      shadowOpacity: 0.35,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 6 },
      elevation: 3,
    },
    btnText: {
      fontSize: 13,
      fontFamily: fontFamily.quicksand.bold,
    },
  }));
