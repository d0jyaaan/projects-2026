import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import Constants from "expo-constants";
import { GoogleSignin } from "@react-native-google-signin/google-signin";
import {
  GoogleAuthProvider,
  onIdTokenChanged,
  signInWithCredential,
  signOut as firebaseSignOut,
  User as FirebaseUser,
} from "firebase/auth";
import { auth, getIdToken } from "../lib/firebase";

const { googleWebClientId } = (Constants.expoConfig?.extra ?? {}) as { googleWebClientId?: string };

GoogleSignin.configure({ webClientId: googleWebClientId });

interface AuthContextValue {
  user: FirebaseUser | null;
  isLoading: boolean;
  /** Dev-only: browsing without signing in, so the Practice tab can be
   * tested on a phone browser or simulator with no Google sign-in set up.
   * Never true in a production build. */
  isGuest: boolean;
  continueAsGuest: () => void;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isGuest, setIsGuest] = useState(false);
  const continueAsGuest = useCallback(() => {
    if (__DEV__) setIsGuest(true);
  }, []);

  useEffect(() => onIdTokenChanged(auth, (firebaseUser) => {
    setUser(firebaseUser);
    setIsLoading(false);
  }), []);

  const signInWithGoogle = useCallback(async () => {
    await GoogleSignin.hasPlayServices();
    const response = await GoogleSignin.signIn();
    if (response.type !== "success") return; // user cancelled -- not an error

    const idToken = response.data.idToken;
    if (!idToken) {
      throw new Error("Google sign-in didn't return an ID token.");
    }
    const credential = GoogleAuthProvider.credential(idToken);
    await signInWithCredential(auth, credential);
  }, []);

  const signOut = useCallback(async () => {
    await GoogleSignin.signOut().catch(() => {});
    await firebaseSignOut(auth);
    setIsGuest(false);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, isLoading, isGuest, continueAsGuest, signInWithGoogle, signOut, getIdToken }),
    [user, isLoading, isGuest, continueAsGuest, signInWithGoogle, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
