import React from "react";
import { Text, TextInput, View, ActivityIndicator } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { SafeAreaProvider } from "react-native-safe-area-context";
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from "@expo-google-fonts/plus-jakarta-sans";
import { ThemeProvider } from "./src/context/ThemeContext";
import { fontFamily } from "./src/theme/typography";
import BubbleTabBar from "./src/components/BubbleTabBar";
import GradeEssayScreen from "./src/screens/GradeEssayScreen";
import HomeScreen from "./src/screens/HomeScreen";
import SenaraiScreen from "./src/screens/SenaraiScreen";
import SettingsScreen from "./src/screens/SettingsScreen";
import ResultsScreen from "./src/screens/ResultsScreen";
import { RootStackParamList } from "./src/navigation/types";

// Applies the regular weight as the app-wide default so every Text/
// TextInput picks it up without touching each individual style -- screens
// that need a heavier weight for emphasis set fontFamily explicitly (see
// src/theme/typography.ts), since each weight is its own font family.
const TextAny = Text as unknown as { defaultProps?: Record<string, unknown> };
const TextInputAny = TextInput as unknown as { defaultProps?: Record<string, unknown> };
TextAny.defaultProps = TextAny.defaultProps || {};
TextAny.defaultProps.style = [{ fontFamily: fontFamily.regular }, TextAny.defaultProps.style];
TextInputAny.defaultProps = TextInputAny.defaultProps || {};
TextInputAny.defaultProps.style = [{ fontFamily: fontFamily.regular }, TextInputAny.defaultProps.style];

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
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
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
