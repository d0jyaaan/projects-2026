/** A select box: shows the chosen value and opens a list to pick from. */
import React, { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Feather } from "@expo/vector-icons";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { fontFamily } from "../theme/typography";

export interface DropdownOption<T> {
  value: T;
  label: string;
  /** Indents the row, e.g. a concept under its chapter. */
  sub?: boolean;
  disabled?: boolean;
}

export function Dropdown<T extends string | number>({
  label,
  value,
  options,
  onChange,
  placeholder,
  disabled,
}: {
  /** Shown above the list and read by screen readers. */
  label: string;
  value: T;
  options: DropdownOption<T>[];
  onChange: (v: T) => void;
  /** Shown greyed out when the first option (the "any" value) is chosen. */
  placeholder?: string;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  const s = useMemo(() => createStyles(colors), [colors]);
  const [open, setOpen] = useState(false);
  const chosen = options.find((o) => o.value === value);
  const isAny = options[0]?.value === value;
  const text = isAny && placeholder ? placeholder : chosen?.label ?? placeholder ?? label;

  return (
    <>
      <TouchableOpacity
        style={[s.box, !isAny && { borderColor: colors.heroRing }, disabled && { opacity: 0.5 }]}
        onPress={() => setOpen(true)}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${chosen?.label ?? "any"}`}
      >
        <Text style={[s.value, isAny && { color: colors.subtleText }]} numberOfLines={1}>
          {text}
        </Text>
        <Feather name="chevron-down" size={16} color={colors.subtleText} />
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={s.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={s.sheet} onPress={() => {}}>
            <Text style={s.title}>{label}</Text>
            <ScrollView style={{ maxHeight: 420 }} contentContainerStyle={{ paddingBottom: 6 }}>
              {options.map((o) => {
                const on = o.value === value;
                return (
                  <TouchableOpacity
                    key={String(o.value)}
                    disabled={o.disabled}
                    style={[s.row, o.sub && { paddingLeft: 32 }, on && { backgroundColor: colors.mintBg }, o.disabled && { opacity: 0.4 }]}
                    onPress={() => {
                      onChange(o.value);
                      setOpen(false);
                    }}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                  >
                    <Text style={[s.rowText, o.sub && s.rowSub, on && { color: colors.mintDeep }]} numberOfLines={2}>
                      {o.label}
                    </Text>
                    {on && <Feather name="check" size={17} color={colors.mintDeep} />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create({
    box: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      paddingHorizontal: 12,
      minHeight: 44,
      flex: 1,
      minWidth: 0,
    },
    value: { flex: 1, fontSize: 14, color: colors.text, fontFamily: fontFamily.nunito.bold },
    backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.35)", justifyContent: "center", padding: 20 },
    sheet: {
      backgroundColor: colors.background,
      borderRadius: 18,
      paddingTop: 16,
      paddingHorizontal: 8,
      width: "100%",
      maxWidth: 440,
      alignSelf: "center",
    },
    title: { fontSize: 16, color: colors.text, fontFamily: fontFamily.quicksand.bold, paddingHorizontal: 12, marginBottom: 8 },
    row: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12, paddingHorizontal: 12, borderRadius: 12 },
    rowText: { flex: 1, fontSize: 15, color: colors.text, fontFamily: fontFamily.nunito.bold },
    rowSub: { fontSize: 14, fontFamily: fontFamily.nunito.regular, color: colors.subtleText },
  });
