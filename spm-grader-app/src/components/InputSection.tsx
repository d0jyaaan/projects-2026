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
import { LinearGradient } from "expo-linear-gradient";
import { InputMode, SubmissionContent, Subject } from "../types";
import { useTheme } from "../context/ThemeContext";
import { withFontFamily } from "../theme/typography";

interface InputSectionProps {
  title: string;
  placeholder: string;
  value: SubmissionContent;
  onChange: (value: SubmissionContent) => void;
  language: Subject;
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
      <Text style={styles.title}>{title}</Text>

      {/* Mode toggle */}
      <View style={styles.toggleRow}>
        <TouchableOpacity
          style={styles.toggleButtonWrapper}
          onPress={() => setMode("text")}
          activeOpacity={0.85}
          accessibilityRole="tab"
          accessibilityState={{ selected: value.mode === "text" }}
        >
          {value.mode === "text" ? (
            <LinearGradient
              colors={[colors.gradA, colors.gradB]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.toggleButtonActive}
            >
              <Text style={[styles.toggleText, { color: colors.onGrad }]}>{copy.write}</Text>
            </LinearGradient>
          ) : (
            <View style={styles.toggleButton}>
              <Text style={[styles.toggleText, { color: colors.subtleText }]}>{copy.write}</Text>
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.toggleButtonWrapper}
          onPress={() => setMode("camera")}
          activeOpacity={0.85}
          accessibilityRole="tab"
          accessibilityState={{ selected: value.mode === "camera" }}
        >
          {value.mode === "camera" ? (
            <LinearGradient
              colors={[colors.gradA, colors.gradB]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.toggleButtonActive}
            >
              <Text style={[styles.toggleText, { color: colors.onGrad }]}>{copy.scan}</Text>
            </LinearGradient>
          ) : (
            <View style={styles.toggleButton}>
              <Text style={[styles.toggleText, { color: colors.subtleText }]}>{copy.scan}</Text>
            </View>
          )}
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
            <LinearGradient
              colors={[colors.gradA, colors.gradB]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.scanButton}
            >
              <Text style={[styles.scanButtonText, { color: colors.onGrad }]}>
                {copy.takePhoto}
              </Text>
            </LinearGradient>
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

const createStyles = (colors: ReturnType<typeof useTheme>["colors"]) =>
  StyleSheet.create(withFontFamily({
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
      fontSize: 12.5,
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
      color: colors.onGrad,
      fontSize: 13,
      fontWeight: "700",
      lineHeight: 14,
    },
    hintText: {
      color: colors.subtleText,
      fontSize: 12.5,
    },
  }));
