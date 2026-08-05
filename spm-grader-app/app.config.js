export default {
  expo: {
    name: "SPM Grader",
    slug: "spm-grader-app",
    version: "1.0.0",
    orientation: "portrait",
    userInterfaceStyle: "automatic",
    icon: "./assets/icon.png",
    splash: {
      image: "./assets/splash.png",
      resizeMode: "contain",
      backgroundColor: "#2f9e5c",
    },
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.spmgrader.app",
      infoPlist: {
        NSCameraUsageDescription:
          "This app uses the camera to capture photos of handwritten questions and essays.",
        NSPhotoLibraryUsageDescription:
          "This app uses your photo library to choose photos of handwritten questions and essays.",
      },
    },
    android: {
      package: "com.spmgrader.app",
      permissions: ["CAMERA", "READ_MEDIA_IMAGES"],
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: "#2f9e5c",
      },
    },
    web: {
      favicon: "./assets/favicon.png",
    },
    plugins: [
      [
        "expo-image-picker",
        {
          cameraPermission:
            "Allow $(PRODUCT_NAME) to access your camera to capture questions and essays.",
          photosPermission:
            "Allow $(PRODUCT_NAME) to access your photos to choose questions and essays.",
        },
      ],
    ],
    extra: {
      // Read from the shell/.env at build & start time — never hardcoded.
      // See .env.example.
      apiBaseUrl: process.env.API_BASE_URL,
      appKey: process.env.APP_SHARED_SECRET,
      eas: {
        projectId: "58899fdb-6dc8-4128-99eb-d759030e8ad9",
      },
    },
  },
};
