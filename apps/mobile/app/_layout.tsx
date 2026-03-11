import "../global.css";
import { useEffect } from "react";
import { Platform, Text } from "react-native";
import { Stack } from "expo-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useRef } from "react";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";

SplashScreen.preventAutoHideAsync();

/* Apenas em native: fonte padrão (na web o global.css aplica via cascade) */
if (Platform.OS !== "web") {
  Text.defaultProps = {
    ...Text.defaultProps,
    style: { fontFamily: "NeueHaasDisplay-Roman" },
  };
}

const queryClient = new QueryClient();

export default function RootLayout() {
  const client = useRef(queryClient).current;

  const [fontsLoaded, fontError] = useFonts({
    "NeueHaasDisplay-Roman": require("../assets/fonts/NeueHaasDisplayRoman.ttf"),
    "NeueHaasDisplay-Light": require("../assets/fonts/NeueHaasDisplayLight.ttf"),
    "NeueHaasDisplay-Medium": require("../assets/fonts/NeueHaasDisplayMedium.ttf"),
    "NeueHaasDisplay-Bold": require("../assets/fonts/NeueHaasDisplayBold.ttf"),
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <QueryClientProvider client={client}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <StatusBar style="light" />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: "#0a0a0a" },
              animation: "slide_from_right",
            }}
          />
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </QueryClientProvider>
  );
}
