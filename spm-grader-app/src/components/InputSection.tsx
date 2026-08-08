import React, { useMemo } from "react";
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
import * as DocumentPicker from "expo-document-picker";
import { InputMode, SubmissionContent, Subject } from "../types";
import { useTheme, ThemeColors } from "../context/ThemeContext";
import { withFontFamily, fontFamily } from "../theme/typography";

interface InputSectionProps {
  title: string;
  placeholder: string;
  value: SubmissionContent;
  onChange: (value: SubmissionContent) => void;
  language: Subject;
}

const RULE_LINE_SPACING = 22;

const countWords = (text: string): number => {
  const trimmed = text.trim();
  if (trimmed.length === 0) return 0;
  return trimmed.split(/\s+/).length;
};

const INPUT_COPY = {
  bm: {
    write: "Tulis",
    scan: "Imbas",
    wordCount: (n: number) => `${n.toLocaleString()} perkataan`,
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
    wordCount: (n: number) => `${n.toLocaleString()} ${n === 1 ? "word" : "words"}`,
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

/** A handful of thin horizontal rules behind the essay/question textarea,
 * echoing the mockup's `.ruledArea` repeating-line background -- purely
 * decorative, sits behind the real TextInput via absoluteFill. */
function RuledLines({ color }: { color: string }) {
  const lines = Math.ceil(200 / RULE_LINE_SPACING);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {Array.from({ length: lines }, (_, i) => (
        <View
          key={i}
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: (i + 1) * RULE_LINE_SPACING,
            height: 1,
            backgroundColor: color,
          }}
        />
      ))}
    </View>
  );
}

export default function InputSection({
  title,
  placeholder,
  value,
  onChange,
  language,
}: InputSectionProps) {
  const { colors } = useTheme();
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
      Alert.alert(copy.cameraPermTitle, copy.cameraPermBody);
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
      Alert.alert(copy.galleryPermTitle, copy.galleryPermBody);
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
      <Text style={styles.title}>{title}</Text>

      {/* Mode toggle */}
      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={[styles.toggleButton, value.mode === "text" && { backgroundColor: colors.accentText }]}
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
          style={[styles.toggleButton, value.mode === "camera" && { backgroundColor: colors.accentText }]}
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
          <View style={styles.ruledWrap}>
            <RuledLines color={colors.paperLine} />
            <TextInput
              style={styles.textArea}
              placeholder={placeholder}
              placeholderTextColor={colors.subtleText}
              multiline
              textAlignVertical="top"
              value={value.text}
              onChangeText={handleTextChange}
            />
          </View>
          <Text style={styles.wordCount}>{copy.wordCount(wordCount)}</Text>
        </View>
      )}

      {/* Camera mode */}
      {value.mode === "camera" && (
        <View>
          <TouchableOpacity onPress={handleTakePhoto} activeOpacity={0.85}>
            <View style={[styles.scanButton, { backgroundColor: colors.accentText }]}>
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
                    style={[styles.removeBadge, { backgroundColor: colors.danger }]}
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
      backgroundColor: colors.chipBg,
      borderWidth: 1.5,
      borderColor: colors.border,
      borderStyle: "dashed",
      borderRadius: 10,
      padding: 16,
      position: "relative",
    },
    tapeCorner: {
      position: "absolute",
      top: -8,
      left: 18,
      width: 36,
      height: 16,
      backgroundColor: `${colors.gold}59`,
      borderRadius: 2,
      transform: [{ rotate: "-8deg" }],
    },
    title: {
      fontSize: 12.5,
      fontWeight: "600",
      letterSpacing: 0.3,
      marginBottom: 10,
      color: colors.text,
      fontFamily: fontFamily.oswald.semibold,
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
      borderRadius: 8,
    },
    toggleText: {
      fontSize: 11.5,
      fontWeight: "600",
      letterSpacing: 0.4,
      textTransform: "uppercase",
      fontFamily: fontFamily.oswald.semibold,
    },
    ruledWrap: {
      borderRadius: 6,
      overflow: "hidden",
    },
    textArea: {
      minHeight: 92,
      borderRadius: 6,
      padding: 10,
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
      borderRadius: 8,
      alignItems: "center",
      marginBottom: 12,
    },
    scanButtonText: {
      fontSize: 12.5,
      fontWeight: "600",
      letterSpacing: 0.5,
      textTransform: "uppercase",
      fontFamily: fontFamily.oswald.semibold,
    },
    secondaryButtonRow: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 12,
    },
    secondaryButton: {
      flex: 1,
      paddingVertical: 11,
      borderRadius: 8,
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
