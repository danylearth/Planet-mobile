import { View, Text, Pressable, Image } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  interpolate,
} from "react-native-reanimated";
import { useMove } from "@planet-earth/shared";

export default function MoveDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { move, isLoading } = useMove(id ?? null);
  const scrollY = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollY.value = e.contentOffset.y;
    },
  });

  const heroStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(scrollY.value, [0, 400], [0, 100]) },
      { scale: interpolate(scrollY.value, [0, 400], [1, 1.05]) },
    ],
  }));

  if (!id || isLoading || !move) {
    return (
      <View className="flex-1 bg-surface items-center justify-center">
        <Text className="text-muted">Loading...</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-surface">
      <Pressable onPress={() => router.back()} className="absolute top-14 left-5 z-10">
        <Text className="text-accent text-lg">← Back</Text>
      </Pressable>
      <Animated.ScrollView
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        className="flex-1"
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={[{ aspectRatio: 4 / 5, overflow: "hidden" }, heroStyle]}>
          <Image
            source={{ uri: move.imageUrl }}
            className="w-full h-full"
            resizeMode="cover"
          />
        </Animated.View>
        <View className="p-5">
          <Text className="text-muted text-sm">@{move.brandHandle}</Text>
          <Text className="text-white text-4xl font-bold mt-1">{move.name}</Text>
          <Text
            className="text-3xl font-bold mt-2"
            style={{ color: move.accentColor ?? "#FFD700" }}
          >
            ${move.priceUsd.toLocaleString()}
          </Text>
          {move.description && (
            <Text className="text-muted text-sm mt-4">{move.description}</Text>
          )}
        </View>
        <View className="h-12 mx-5 rounded-full bg-white/10 items-center justify-center mb-8">
          <Text className="text-muted text-sm">Now — timeline scrubber</Text>
        </View>
      </Animated.ScrollView>
    </View>
  );
}
