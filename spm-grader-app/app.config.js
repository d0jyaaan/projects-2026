export default {
  expo: {
    name: "SPM Grader",
    slug: "spm-grader-app",
    version: "1.0.0",
    // Lets Stripe Checkout redirect back into the app after payment (see
    // UpgradeScreen.tsx / billing.py's CHECKOUT_SUCCESS_URL/CANCEL_URL).
    scheme: "spmgrader",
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
      // No iOS config yet -- Google Sign-In needs a separate iOS OAuth
      // client + urlScheme (iosUrlScheme) once iOS testing starts. Android
      // needs nothing extra here; it derives everything from
      // googleWebClientId below plus the SHA-1 registered in Firebase.
      "@react-native-google-signin/google-signin",
    ],
    extra: {
      // Read from the shell/.env at build & start time — never hardcoded.
      // See .env.example.
      apiBaseUrl: process.env.API_BASE_URL,
      appKey: process.env.APP_SHARED_SECRET,
      firebaseApiKey: process.env.FIREBASE_API_KEY,
      firebaseAuthDomain: process.env.FIREBASE_AUTH_DOMAIN,
      firebaseProjectId: process.env.FIREBASE_PROJECT_ID,
      firebaseAppId: process.env.FIREBASE_APP_ID,
      googleWebClientId: process.env.GOOGLE_WEB_CLIENT_ID,
      // Question bank (public read). The publishable key is safe to ship.
      supabaseUrl: process.env.SUPABASE_URL,
      supabaseKey: process.env.SUPABASE_KEY,
      eas: {
        projectId: "58899fdb-6dc8-4128-99eb-d759030e8ad9",
      },
    },
  },
};
