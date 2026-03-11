import { useEffect } from "react";
import { View, Pressable } from "react-native";
import { useRouter } from "expo-router";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import Ionicons from "@expo/vector-icons/Ionicons";

export function MicButton() {
  const scale = useSharedValue(1);
  const ringOpacity = useSharedValue(0.6);

  useEffect(() => {
    ringOpacity.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1200 }),
        withTiming(0.5, { duration: 1200 })
      ),
      -1,
      true
    );
  }, [ringOpacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const ringStyle = useAnimatedStyle(() => ({
    opacity: ringOpacity.value,
  }));

  const router = useRouter();

  return (
    <View nativeID="mic-button" className="items-center justify-center">
      <Animated.View
        nativeID="mic-button-ring"
        style={[
          {
            position: "absolute",
            width: 100,
            height: 100,
            borderRadius: 50,
            borderWidth: 2,
            borderColor: "rgba(255,255,255,0.8)",
            borderStyle: "dashed",
          },
          ringStyle,
        ]}
      />
      <Pressable
        nativeID="btn-mic"
        onPressIn={() => {
          scale.value = withTiming(1.05, { duration: 100 });
        }}
        onPressOut={() => {
          scale.value = withTiming(1, { duration: 200 });
        }}
        onPress={() => router.push("/dot")}
        style={{ width: 90, height: 90, borderRadius: 45 }}
        className="items-center justify-center"
      >
        <Animated.View
          style={[
            animatedStyle,
            { position: "absolute", width: 90, height: 90, borderRadius: 45 },
          ]}
          pointerEvents="none"
        />
        <Ionicons name="mic" size={36} color="#fff" />
      </Pressable>
    </View>
  );
}
