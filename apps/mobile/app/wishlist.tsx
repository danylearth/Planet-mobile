import { View, Text, ScrollView, Pressable, Image } from "react-native";
import { useRouter } from "expo-router";
import { useWishlist } from "@planet-earth/shared";

export default function WishlistScreen() {
  const router = useRouter();
  const { wishlist, isLoading } = useWishlist();

  if (isLoading) {
    return (
      <View className="flex-1 bg-surface items-center justify-center">
        <Text className="text-muted">Loading wishlist...</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-surface">
      <View className="pt-14 px-5 pb-4">
        <Pressable onPress={() => router.back()} className="mb-4">
          <Text className="text-accent text-lg">← Back</Text>
        </Pressable>
        <View className="flex-row items-center justify-between">
          <Text className="text-white text-3xl font-bold">Year Wishlist</Text>
          {wishlist.length > 0 && (
            <View className="bg-accent px-2 py-1 rounded-full">
              <Text className="text-black text-sm font-bold">{wishlist.length}</Text>
            </View>
          )}
        </View>
      </View>
      <ScrollView className="flex-1 px-5 pb-8" showsVerticalScrollIndicator={false}>
        <View className="flex-row flex-wrap justify-between">
          {wishlist.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => router.push(`/moves/${item.moveId}`)}
              className="w-[48%] mb-4 rounded-xl overflow-hidden"
            >
              <View className="relative aspect-square">
                <Image
                  source={{ uri: item.imageUrl }}
                  className="w-full h-full"
                  resizeMode="cover"
                />
                {item.priority <= 2 && (
                  <View className="absolute top-2 right-2 bg-accent px-2 py-0.5 rounded-full">
                    <Text className="text-black text-xs font-bold">{item.priority}</Text>
                  </View>
                )}
              </View>
              <View className="p-2 bg-[#141414]">
                <Text className="text-accent font-bold">${item.priceUsd.toLocaleString()}</Text>
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
