import React from "react";
import { Text, TextInput, View, ActivityIndicator } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useFonts } from "expo-font";
import {
  Oswald_300Light,
  Oswald_400Regular,
  Oswald_500Medium,
  Oswald_600SemiBold,
  Oswald_700Bold,
} from "@expo-google-fonts/oswald";
import {
  PublicSans_400Regular,
  PublicSans_500Medium,
  PublicSans_600SemiBold,
  PublicSans_700Bold,
  PublicSans_800ExtraBold,
} from "@expo-google-fonts/public-sans";
import { Kalam_300Light, Kalam_400Regular, Kalam_700Bold } from "@expo-google-fonts/kalam";
import { ThemeProvider } from "./src/context/ThemeContext";
import { fontFamily } from "./src/theme/typography";
import BubbleTabBar from "./src/components/BubbleTabBar";
import GradeEssayScreen from "./src/screens/GradeEssayScreen";
import HomeScreen from "./src/screens/HomeScreen";
import SenaraiScreen from "./src/screens/SenaraiScreen";
import SettingsScreen from "./src/screens/SettingsScreen";
import ResultsScreen from "./src/screens/ResultsScreen";
import { RootStackParamList } from "./src/navigation/types";

// Applies Public Sans regular as the app-wide default so every Text/
// TextInput picks it up without touching each individual style -- screens
// that need a heavier weight, or Oswald/Kalam for display/handwriting
// text, set fontFamily explicitly (see src/theme/typography.ts), since
// each family+weight combination is its own font family.
const TextAny = Text as unknown as { defaultProps?: Record<string, unknown> };
const TextInputAny = TextInput as unknown as { defaultProps?: Record<string, unknown> };
TextAny.defaultProps = TextAny.defaultProps || {};
TextAny.defaultProps.style = [{ fontFamily: fontFamily.publicSans.regular }, TextAny.defaultProps.style];
TextInputAny.defaultProps = TextInputAny.defaultProps || {};
TextInputAny.defaultProps.style = [{ fontFamily: fontFamily.publicSans.regular }, TextInputAny.defaultProps.style];

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator<RootStackParamList>();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <BubbleTabBar {...props} />}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Nilai Esei" component={GradeEssayScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    Oswald_300Light,
    Oswald_400Regular,
    Oswald_500Medium,
    Oswald_600SemiBold,
    Oswald_700Bold,
    PublicSans_400Regular,
    PublicSans_500Medium,
    PublicSans_600SemiBold,
    PublicSans_700Bold,
    PublicSans_800ExtraBold,
    Kalam_300Light,
    Kalam_400Regular,
    Kalam_700Bold,
  });

  if (!fontsLoaded) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <NavigationContainer>
          <Stack.Navigator screenOptions={{ headerShown: false }}>
            <Stack.Screen name="MainTabs" component={MainTabs} />
            <Stack.Screen name="Results" component={ResultsScreen} />
            <Stack.Screen name="Senarai" component={SenaraiScreen} />
          </Stack.Navigator>
        </NavigationContainer>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
