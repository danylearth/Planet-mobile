import { View, Text, ScrollView, Pressable, Image } from "react-native";
import { useRouter } from "expo-router";
import { useMoves } from "@planet-earth/shared";

export default function MovesScreen() {
  const router = useRouter();
  const { moves, isLoading } = useMoves();

  if (isLoading) {
    return (
      <View className="flex-1 bg-surface items-center justify-center">
        <Text className="text-muted">Loading moves...</Text>
      </View>
    );
  }

  const featured = moves[0];
  const rest = moves.slice(1);

  return (
    <View className="flex-1 bg-surface">
      <View className="pt-14 px-5 pb-4">
        <Pressable onPress={() => router.back()} className="mb-4">
          <Text className="text-accent text-lg">← Back</Text>
        </Pressable>
        <Text className="text-white text-3xl font-bold">Moves</Text>
        <Text className="text-muted text-sm">Loot that counts</Text>
      </View>
      <ScrollView className="flex-1 pb-8" showsVerticalScrollIndicator={false}>
        {featured && (
          <Pressable
            onPress={() => router.push(`/moves/${featured.id}`)}
            className="mx-5 mb-6 rounded-2xl overflow-hidden"
          >
            <View className="aspect-[4/5] relative">
              <Image
                source={{ uri: featured.imageUrl }}
                className="absolute inset-0 w-full h-full"
                resizeMode="cover"
              />
              <View className="absolute bottom-0 left-0 right-0 p-4 bg-black/60">
                <Text className="text-muted text-xs">@{featured.brandHandle}</Text>
                <Text className="text-white text-2xl font-bold">{featured.name}</Text>
                <Text
                  className="text-xl font-bold mt-1"
                  style={{ color: featured.accentColor ?? "#FFD700" }}
                >
                  ${featured.priceUsd.toLocaleString()}
                </Text>
              </View>
            </View>
          </Pressable>
        )}
        <Text className="text-muted text-sm px-5 mb-3">More</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="scrollbar-hide px-5 pb-8">
          {rest.map((m) => (
            <Pressable
              key={m.id}
              onPress={() => router.push(`/moves/${m.id}`)}
              className="w-40 mr-4 rounded-xl overflow-hidden"
            >
              <Image
                source={{ uri: m.imageUrl }}
                className="w-full aspect-[4/5]"
                resizeMode="cover"
              />
              <View className="p-2 bg-[#141414]">
                <Text className="text-white font-bold" numberOfLines={1}>
                  {m.name}
                </Text>
                <Text className="text-accent font-bold">
                  ${m.priceUsd.toLocaleString()}
                </Text>
              </View>
            </Pressable>
          ))}
        </ScrollView>
      </ScrollView>
    </View>
  );
}
