import React from "react";
import { Text, TextInput, View, ActivityIndicator } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useFonts } from "expo-font";
import {
  Quicksand_500Medium,
  Quicksand_600SemiBold,
  Quicksand_700Bold,
} from "@expo-google-fonts/quicksand";
import {
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
} from "@expo-google-fonts/nunito";
import { ThemeProvider, useTheme } from "./src/context/ThemeContext";
import { LanguageProvider } from "./src/context/LanguageContext";
import { AppAlertProvider } from "./src/context/AppAlertContext";
import { NotificationProvider } from "./src/context/NotificationContext";
import { AuthProvider, useAuth } from "./src/context/AuthContext";
import { fontFamily } from "./src/theme/typography";
import BubbleTabBar from "./src/components/BubbleTabBar";
import EssaysScreen from "./src/screens/essays/EssaysScreen";
import EssaySubjectScreen from "./src/screens/essays/EssaySubjectScreen";
import MarkEssayScreen from "./src/screens/essays/MarkEssayScreen";
import HomeScreen from "./src/screens/HomeScreen";
import SenaraiScreen from "./src/screens/SenaraiScreen";
import SettingsScreen from "./src/screens/SettingsScreen";
import ResultsScreen from "./src/screens/ResultsScreen";
import NotificationsScreen from "./src/screens/NotificationsScreen";
import SignInScreen from "./src/screens/SignInScreen";
import UpgradeScreen from "./src/screens/UpgradeScreen";
import PracticeScreen from "./src/screens/practice/PracticeScreen";
import SubjectScreen from "./src/screens/practice/SubjectScreen";
import QuestionBrowserScreen from "./src/screens/practice/QuestionBrowserScreen";
import QuestionScreen from "./src/screens/practice/QuestionScreen";
import PaperBuilderScreen from "./src/screens/practice/PaperBuilderScreen";
import PracticeProgressScreen from "./src/screens/practice/PracticeProgressScreen";
import WeakTopicsScreen from "./src/screens/practice/WeakTopicsScreen";
import ProfileScreen from "./src/screens/ProfileScreen";
import { PracticeProvider } from "./src/practice/PracticeContext";
import { BankProvider } from "./src/practice/remote";
import { RootStackParamList } from "./src/navigation/types";

// Applies Nunito regular as the app-wide default so every Text/
// TextInput picks it up without touching each individual style -- screens
// that need a heavier weight, or Quicksand for display text, set
// fontFamily explicitly (see src/theme/typography.ts), since each
// family+weight combination is its own font family.
const TextAny = Text as unknown as { defaultProps?: Record<string, unknown> };
const TextInputAny = TextInput as unknown as { defaultProps?: Record<string, unknown> };
TextAny.defaultProps = TextAny.defaultProps || {};
TextAny.defaultProps.style = [{ fontFamily: fontFamily.nunito.regular }, TextAny.defaultProps.style];
TextInputAny.defaultProps = TextInputAny.defaultProps || {};
TextInputAny.defaultProps.style = [{ fontFamily: fontFamily.nunito.regular }, TextInputAny.defaultProps.style];

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator<RootStackParamList>();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <BubbleTabBar {...props} />}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Nilai Esei" component={EssaysScreen} />
      <Tab.Screen name="Practice" component={PracticeScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
}

// Renders SignInScreen in place of the whole nav tree until the user signs
// in -- simpler than threading an auth check through every screen.
function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, isLoading, isGuest } = useAuth();
  const { colors } = useTheme();

  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}>
        <ActivityIndicator color={colors.heroRing} />
      </View>
    );
  }

  if (!user && !isGuest) {
    return <SignInScreen />;
  }

  return <>{children}</>;
}

export default function App() {
  const [fontsLoaded] = useFonts({
    Quicksand_500Medium,
    Quicksand_600SemiBold,
    Quicksand_700Bold,
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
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
      <LanguageProvider>
        <AppAlertProvider>
          <AuthProvider>
            <NotificationProvider>
              <AuthGate>
                <BankProvider>
                <PracticeProvider>
                <NavigationContainer>
                  <Stack.Navigator screenOptions={{ headerShown: false }}>
                    <Stack.Screen name="MainTabs" component={MainTabs} />
                    <Stack.Screen name="Results" component={ResultsScreen} />
                    <Stack.Screen name="EssaySubject" component={EssaySubjectScreen} />
                    <Stack.Screen name="MarkEssay" component={MarkEssayScreen} />
                    <Stack.Screen name="Senarai" component={SenaraiScreen} />
                    <Stack.Screen name="Notifications" component={NotificationsScreen} />
                    <Stack.Screen name="Upgrade" component={UpgradeScreen} />
                    <Stack.Screen name="PracticeSubject" component={SubjectScreen} />
                    <Stack.Screen name="QuestionBrowser" component={QuestionBrowserScreen} />
                    <Stack.Screen name="Question" component={QuestionScreen} />
                    <Stack.Screen name="PaperBuilder" component={PaperBuilderScreen} />
                    <Stack.Screen name="PracticeProgress" component={PracticeProgressScreen} />
                    <Stack.Screen name="WeakTopics" component={WeakTopicsScreen} />
                    <Stack.Screen name="Profile" component={ProfileScreen} />
                  </Stack.Navigator>
                </NavigationContainer>
                </PracticeProvider>
                </BankProvider>
              </AuthGate>
            </NotificationProvider>
          </AuthProvider>
        </AppAlertProvider>
      </LanguageProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
