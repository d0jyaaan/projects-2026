import { initializeApp, getApps, getApp } from "firebase/app";
import { initializeAuth, getAuth, Auth } from "firebase/auth";
// @ts-expect-error -- getReactNativePersistence is real and resolves fine
// at runtime via Metro's "react-native" package export condition, but the
// firebase package's unified public .d.ts (which plain tsc resolves
// instead, since "types" precedes "react-native" in its exports map) omits
// this RN-only API. Known firebase-js-sdk typings gap, not a bug here.
import { getReactNativePersistence } from "firebase/auth";
import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";

const rawExtra = (Constants.expoConfig?.extra ?? {}) as {
  firebaseApiKey?: string;
  firebaseAuthDomain?: string;
  firebaseProjectId?: string;
  firebaseAppId?: string;
};

const firebaseConfig = {
  apiKey: rawExtra.firebaseApiKey,
  authDomain: rawExtra.firebaseAuthDomain,
  projectId: rawExtra.firebaseProjectId,
  appId: rawExtra.firebaseAppId,
};

/** True when the Firebase keys are in .env. Without them the app still
 * starts (the dev-only guest mode works), but Google sign-in is off. */
export const isFirebaseConfigured = !!firebaseConfig.apiKey;

// initializeAuth() throws if called more than once against the same app
// (e.g. during Fast Refresh in dev) -- fall back to the already-initialized
// instance rather than crashing.
let auth: Auth | null = null;
if (isFirebaseConfigured) {
  const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
  try {
    auth = initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } catch {
    auth = getAuth(app);
  }
} else {
  console.warn("Firebase keys are missing from .env, so sign-in is off. See .env.example.");
}

export { auth };

/** The current user's Firebase ID token, or null when signed out. Used by
 * gradingApi.ts to attach an Authorization header -- a plain function
 * rather than something threaded through React context, since the API
 * client is a set of module-level functions, not a component. */
export async function getIdToken(): Promise<string | null> {
  const user = auth?.currentUser;
  if (!user) return null;
  return user.getIdToken();
}
