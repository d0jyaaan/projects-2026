import React, { useMemo } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  ScrollView,
  StyleSheet,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as DocumentPicker from "expo-document-picker";
import { Feather, Ionicons } from "@expo/vector-icons";
import { InputMode, SubmissionContent, Subject } from "../types";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { useAppAlert } from "../context/AppAlertContext";
import { withFontFamily, fontFamily } from "../theme/typography";

interface InputSectionProps {
  title: string;
  placeholder: string;
  value: SubmissionContent;
  onChange: (value: SubmissionContent) => void;
  language: Subject;
  /** Small icon chip next to the title, e.g. "feather" for Soalan,
   * "file-text" for Esei -- purely decorative, distinguishes the two
   * cards at a glance. */
  icon: keyof typeof Feather.glyphMap;
  /** Larger, low-opacity illustration in the card's top-right corner --
   * same decorative language as the Home hero's leaf accent. */
  decoration: keyof typeof Ionicons.glyphMap;
}

const countWords = (text: string): number => {
  const trimmed = text.trim();
  if (trimmed.length === 0) return 0;
  return trimmed.split(/\s+/).length;
};

const INPUT_COPY = {
  bm: {
    write: "Tulis",
    scan: "Imbas",
    wordCount: (n: number) => `${n.toLocaleString("ms-MY")} perkataan`,
    takePhoto: "Ambil gambar",
    chooseGallery: "Pilih dari galeri",
    chooseFile: "Pilih fail",
    hintText: "Anda boleh tambah lebih daripada satu muka surat jika esei panjang.",
    cameraPermTitle: "Akses kamera diperlukan",
    cameraPermBody: "Hidupkan akses kamera dalam tetapan peranti anda untuk mengambil gambar.",
    galleryPermTitle: "Akses galeri foto diperlukan",
    galleryPermBody: "Hidupkan akses galeri foto dalam tetapan peranti anda untuk memilih gambar.",
  },
  english: {
    write: "Write",
    scan: "Scan",
    wordCount: (n: number) => `${n.toLocaleString("en-GB")} ${n === 1 ? "word" : "words"}`,
    takePhoto: "Take photo",
    chooseGallery: "Choose from gallery",
    chooseFile: "Choose file",
    hintText: "You can add more than one page if the essay runs long.",
    cameraPermTitle: "Camera access needed",
    cameraPermBody: "Turn on camera access in your device settings to take a photo.",
    galleryPermTitle: "Photo library access needed",
    galleryPermBody: "Turn on photo library access in your device settings to choose a photo.",
  },
} as const;

export default function InputSection({
  title,
  placeholder,
  value,
  onChange,
  language,
  icon,
  decoration,
}: InputSectionProps) {
  const { colors } = useTheme();
  const { showAlert } = useAppAlert();
  const copy = INPUT_COPY[language];

  const setMode = (mode: InputMode) => {
    onChange({ ...value, mode });
  };

  const handleTextChange = (text: string) => {
    onChange({ ...value, text });
  };

  const addPhoto = (uri: string) => {
    onChange({
      ...value,
      photoUris: [...value.photoUris, uri],
    });
  };

  const handleTakePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      showAlert(copy.cameraPermTitle, copy.cameraPermBody);
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      quality: 0.8,
      base64: false,
      allowsEditing: true,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      addPhoto(result.assets[0].uri);
    }
  };

  const handlePickFromGallery = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      showAlert(copy.galleryPermTitle, copy.galleryPermBody);
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      quality: 0.8,
      base64: false,
      allowsEditing: true,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      addPhoto(result.assets[0].uri);
    }
  };

  const handlePickFile = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: "image/*",
      copyToCacheDirectory: true,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      addPhoto(result.assets[0].uri);
    }
  };

  const handleRemovePhoto = (uri: string) => {
    onChange({
      ...value,
      photoUris: value.photoUris.filter((p) => p !== uri),
    });
  };

  const styles = useMemo(() => createStyles(colors), [colors]);
  const wordCount = countWords(value.text);

  return (
    <View style={styles.container}>
      <View style={styles.tapeCorner} />
      <Ionicons name={decoration} size={54} color={colors.mintRing} style={styles.decoration} />
      <View style={styles.titleRow}>
        <View style={styles.titleIcon}>
          <Feather name={icon} size={13} color={colors.mintDeep} />
        </View>
        <Text style={styles.title}>{title}</Text>
      </View>

      {/* Mode toggle */}
      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleButton, value.mode === "text" && { backgroundColor: colors.heroRing }]}
          onPress={() => setMode("text")}
          activeOpacity={0.85}
          accessibilityRole="tab"
          accessibilityState={{ selected: value.mode === "text" }}
        >
          <Text style={[styles.toggleText, { color: value.mode === "text" ? colors.surface : colors.subtleText }]}>
            {copy.write}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.toggleButton, value.mode === "camera" && { backgroundColor: colors.heroRing }]}
          onPress={() => setMode("camera")}
          activeOpacity={0.85}
          accessibilityRole="tab"
          accessibilityState={{ selected: value.mode === "camera" }}
        >
          <Text style={[styles.toggleText, { color: value.mode === "camera" ? colors.surface : colors.subtleText }]}>
            {copy.scan}
          </Text>
        </TouchableOpacity>
      </View>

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
          <Text style={styles.wordCount}>{copy.wordCount(wordCount)}</Text>
        </View>
      )}

      {/* Camera mode */}
      {value.mode === "camera" && (
        <View>
          <TouchableOpacity onPress={handleTakePhoto} activeOpacity={0.85}>
            <View style={[styles.scanButton, { backgroundColor: colors.heroRing }]}>
              <Text style={[styles.scanButtonText, { color: colors.surface }]}>{copy.takePhoto}</Text>
            </View>
          </TouchableOpacity>

          <View style={styles.secondaryButtonRow}>
            <TouchableOpacity
              style={[styles.secondaryButton, { borderColor: colors.border }]}
              onPress={handlePickFromGallery}
              activeOpacity={0.85}
            >
              <Text style={[styles.secondaryButtonText, { color: colors.text }]}>
                {copy.chooseGallery}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.secondaryButton, { borderColor: colors.border }]}
              onPress={handlePickFile}
              activeOpacity={0.85}
            >
              <Text style={[styles.secondaryButtonText, { color: colors.text }]}>
                {copy.chooseFile}
              </Text>
            </TouchableOpacity>
          </View>

          {value.photoUris.length > 0 && (
            <ScrollView
              horizontal
              style={styles.photoRow}
              showsHorizontalScrollIndicator={false}
            >
              {value.photoUris.map((uri, index) => (
                <View key={uri} style={styles.photoWrapper}>
                  <Image
                    source={{ uri }}
                    style={styles.photoThumb}
                    resizeMode="cover"
                    resizeMethod="resize"
                  />
                  <Text style={styles.photoPageNumber}>{index + 1}</Text>
                  <TouchableOpacity
                    style={[styles.removeBadge, { backgroundColor: colors.dangerRing }]}
                    onPress={() => handleRemovePhoto(uri)}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove photo ${index + 1}`}
                  >
                    <Text style={styles.removeBadgeText}>×</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>
          )}

          {value.photoUris.length === 0 && (
            <Text style={styles.hintText}>{copy.hintText}</Text>
          )}
        </View>
      )}
    </View>
  );
}

const createStyles = (colors: ThemeColors) =>
  StyleSheet.create(withFontFamily({
    container: {
      marginBottom: 20,
      backgroundColor: colors.panel,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 20,
      padding: 16,
      position: "relative",
    },
    decoration: {
      position: "absolute",
      top: -8,
      right: -8,
      opacity: 0.16,
    },
    tapeCorner: {
      position: "absolute",
      top: -8,
      right: 22,
      width: 38,
      height: 16,
      backgroundColor: `${colors.butterRing}66`,
      borderRadius: 2,
      transform: [{ rotate: "6deg" }],
      zIndex: 1,
    },
    titleRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginBottom: 12,
    },
    titleIcon: {
      width: 26,
      height: 26,
      borderRadius: 9,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.mintBg,
    },
    title: {
      fontSize: 13,
      fontWeight: "600",
      letterSpacing: 0.3,
      color: colors.text,
      fontFamily: fontFamily.quicksand.semibold,
    },
    toggleRow: {
      flexDirection: "row",
      marginBottom: 14,
      gap: 3,
    },
    toggleButton: {
      flex: 1,
      paddingVertical: 9,
      alignItems: "center",
      borderRadius: 12,
    },
    toggleText: {
      fontSize: 11.5,
      fontWeight: "600",
      letterSpacing: 0.4,
      textTransform: "uppercase",
      fontFamily: fontFamily.quicksand.semibold,
    },
    textArea: {
      minHeight: 92,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      padding: 12,
      fontSize: 13.5,
      color: colors.text,
      textAlign: "justify",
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
    },
    scanButtonText: {
      fontSize: 12.5,
      fontWeight: "600",
      letterSpacing: 0.5,
      textTransform: "uppercase",
      fontFamily: fontFamily.quicksand.semibold,
    },
    secondaryButtonRow: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 12,
    },
    secondaryButton: {
      flex: 1,
      paddingVertical: 11,
      borderRadius: 12,
      borderWidth: 1,
      alignItems: "center",
    },
    secondaryButtonText: {
      fontSize: 12,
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
      borderRadius: 6,
      backgroundColor: colors.border,
    },
    photoPageNumber: {
      position: "absolute",
      bottom: 6,
      left: 6,
      fontSize: 11,
      fontWeight: "700",
      color: colors.surface,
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
      color: colors.surface,
      fontSize: 13,
      fontWeight: "700",
      lineHeight: 14,
    },
    hintText: {
      color: colors.subtleText,
      fontSize: 12.5,
    },
  }));
