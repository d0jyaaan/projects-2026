export default {
  expo: {
    name: "SPM Grader",
    slug: "spm-grader-app",
    version: "1.0.0",
    orientation: "portrait",
    userInterfaceStyle: "automatic",
    ios: {
      supportsTablet: true,
      infoPlist: {
        NSCameraUsageDescription:
          "This app uses the camera to capture photos of handwritten questions and essays.",
      },
    },
    android: {
      permissions: ["CAMERA"],
    },
    plugins: [
      [
        "expo-image-picker",
        {
          cameraPermission:
            "Allow $(PRODUCT_NAME) to access your camera to capture questions and essays.",
        },
      ],
    ],
    extra: {
      // Read from the shell/.env at build & start time — never hardcoded.
      // See .env.example.
      gradeEndpoint: process.env.GRADE_ENDPOINT,
      appKey: process.env.APP_SHARED_SECRET,
    },
  },
};
