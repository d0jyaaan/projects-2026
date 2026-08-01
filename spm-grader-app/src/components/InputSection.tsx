import React from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  ScrollView,
  StyleSheet,
  Alert,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { InputMode, SubmissionContent } from "../types";
import { useTheme } from "../context/ThemeContext";

interface InputSectionProps {
  title: string;
  placeholder: string;
  value: SubmissionContent;
  onChange: (value: SubmissionContent) => void;
  allowCamera?: boolean;
}

const countWords = (text: string): number => {
  const trimmed = text.trim();
  if (trimmed.length === 0) return 0;
  return trimmed.split(/\s+/).length;
};

export default function InputSection({
  title,
  placeholder,
  value,
  onChange,
  allowCamera = true,
}: InputSectionProps) {
  const { colors } = useTheme();

  const setMode = (mode: InputMode) => {
    onChange({ ...value, mode });
  };

  const handleTextChange = (text: string) => {
    onChange({ ...value, text });
  };

  const handleTakePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        "Camera access needed",
        "Turn on camera access in your device settings to take a photo."
      );
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      quality: 0.8,
      base64: false,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      onChange({
        ...value,
        photoUris: [...value.photoUris, result.assets[0].uri],
      });
    }
  };

  const handleRemovePhoto = (uri: string) => {
    onChange({
      ...value,
      photoUris: value.photoUris.filter((p) => p !== uri),
    });
  };

  const styles = createStyles(colors);
  const wordCount = countWords(value.text);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>

      {/* Mode toggle */}
      {allowCamera && (
        <View style={styles.toggleRow}>
          <TouchableOpacity
            style={styles.toggleButtonWrapper}
            onPress={() => setMode("text")}
            activeOpacity={0.85}
          >
            {value.mode === "text" ? (
              <LinearGradient
                colors={[colors.gradA, colors.gradB]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.toggleButtonActive}
              >
                <Text style={[styles.toggleText, { color: colors.onGrad }]}>Write</Text>
              </LinearGradient>
            ) : (
              <View style={styles.toggleButton}>
                <Text style={[styles.toggleText, { color: colors.subtleText }]}>Write</Text>
              </View>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.toggleButtonWrapper}
            onPress={() => setMode("camera")}
            activeOpacity={0.85}
          >
            {value.mode === "camera" ? (
              <LinearGradient
                colors={[colors.gradA, colors.gradB]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.toggleButtonActive}
              >
                <Text style={[styles.toggleText, { color: colors.onGrad }]}>Scan</Text>
              </LinearGradient>
            ) : (
              <View style={styles.toggleButton}>
                <Text style={[styles.toggleText, { color: colors.subtleText }]}>Scan</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      )}

      {/* Text mode */}
      {value.mode === "text" && (
        <View>
          <TextInput
            style={styles.textArea}
            placeholder={placeholder}
            placeholderTextColor={colors.subtleText}
            multiline
            textAlignVertical="top"
            value={value.text}
            onChangeText={handleTextChange}
          />
          <Text style={styles.wordCount}>
            {wordCount.toLocaleString()} {wordCount === 1 ? "word" : "words"}
          </Text>
        </View>
      )}

      {/* Camera mode */}
      {allowCamera && value.mode === "camera" && (
        <View>
          <TouchableOpacity onPress={handleTakePhoto} activeOpacity={0.85}>
            <LinearGradient
              colors={[colors.gradA, colors.gradB]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.scanButton}
            >
              <Text style={[styles.scanButtonText, { color: colors.onGrad }]}>
                Take photo
              </Text>
            </LinearGradient>
          </TouchableOpacity>

          {value.photoUris.length > 0 && (
            <ScrollView
              horizontal
              style={styles.photoRow}
              showsHorizontalScrollIndicator={false}
            >
              {value.photoUris.map((uri, index) => (
                <View key={uri} style={styles.photoWrapper}>
                  <Image source={{ uri }} style={styles.photoThumb} />
                  <Text style={styles.photoPageNumber}>{index + 1}</Text>
                  <TouchableOpacity
                    style={[styles.removeBadge, { backgroundColor: colors.danger }]}
                    onPress={() => handleRemovePhoto(uri)}
                  >
                    <Text style={styles.removeBadgeText}>×</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
          )}

          {value.photoUris.length === 0 && (
            <Text style={styles.hintText}>
              You can add more than one page if the essay runs long.
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

const createStyles = (colors: ReturnType<typeof useTheme>["colors"]) =>
  StyleSheet.create({
    container: {
      marginBottom: 20,
      backgroundColor: colors.surface,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderRadius: 22,
      padding: 18,
    },
    title: {
      fontSize: 15,
      fontWeight: "600",
      marginBottom: 14,
      color: colors.text,
    },
    toggleRow: {
      flexDirection: "row",
      marginBottom: 14,
      gap: 3,
    },
    toggleButtonWrapper: {
      flex: 1,
    },
    toggleButton: {
      paddingVertical: 9,
      alignItems: "center",
      borderRadius: 10,
    },
    toggleButtonActive: {
      paddingVertical: 9,
      alignItems: "center",
      borderRadius: 10,
    },
    toggleText: {
      fontSize: 13.5,
      fontWeight: "600",
    },
    textArea: {
      minHeight: 92,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      padding: 12,
      fontSize: 13.5,
      color: colors.text,
    },
    wordCount: {
      textAlign: "right",
      fontSize: 11.5,
      color: colors.subtleText,
      marginTop: 6,
    },
    scanButton: {
      paddingVertical: 13,
      borderRadius: 14,
      alignItems: "center",
      marginBottom: 12,
      shadowColor: colors.gradB,
      shadowOpacity: 1,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 6 },
      elevation: 3,
    },
    scanButtonText: {
      fontSize: 14,
      fontWeight: "600",
    },
    photoRow: {
      flexDirection: "row",
    },
    photoWrapper: {
      marginRight: 10,
      position: "relative",
    },
    photoThumb: {
      width: 52,
      height: 68,
      borderRadius: 8,
      backgroundColor: colors.border,
    },
    photoPageNumber: {
      position: "absolute",
      bottom: 6,
      left: 6,
      fontSize: 11,
      fontWeight: "700",
      color: colors.onGrad,
    },
    removeBadge: {
      position: "absolute",
      top: -6,
      right: -6,
      width: 20,
      height: 20,
      borderRadius: 10,
      alignItems: "center",
      justifyContent: "center",
    },
    removeBadgeText: {
      color: "#fff",
      fontSize: 13,
      fontWeight: "700",
      lineHeight: 14,
    },
    hintText: {
      color: colors.subtleText,
      fontSize: 12.5,
    },
  });
