import { View, Text, ScrollView, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { useMissions } from "@planet-earth/shared";

function formatCountdown(iso: string) {
  const end = new Date(iso).getTime();
  const now = Date.now();
  const d = Math.max(0, end - now);
  const days = Math.floor(d / 86400000);
  const h = Math.floor((d % 86400000) / 3600000);
  const m = Math.floor((d % 3600000) / 60000);
  const s = Math.floor((d % 60000) / 1000);
  return `${String(days).padStart(2, "0")}:${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function MissionsScreen() {
  const router = useRouter();
  const { missions, isLoading } = useMissions();

  if (isLoading) {
    return (
      <View className="flex-1 bg-surface items-center justify-center">
        <Text className="text-muted">Loading missions...</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-surface">
      <View className="pt-14 px-5 pb-4">
        <Pressable onPress={() => router.back()} className="mb-4">
          <Text className="text-accent text-lg">← Back</Text>
        </Pressable>
        <Text className="text-white text-3xl font-bold">Missions</Text>
        <Text className="text-muted text-sm mt-1">{missions.length} active</Text>
      </View>
      <ScrollView className="flex-1 px-5 pb-8" showsVerticalScrollIndicator={false}>
        {missions.map((m) => (
          <Pressable
            key={m.id}
            onPress={() => router.push(`/missions/${m.id}`)}
            className="rounded-2xl bg-[#141414] border border-white/10 overflow-hidden mb-4"
          >
            {m.imageUrl && (
              <View className="h-40">
                <Text className="text-white p-4 font-bold text-lg">{m.title}</Text>
              </View>
            )}
            <View className="p-4">
              <Text className="text-white font-bold text-xl mb-1">{m.title}</Text>
              <Text className="text-muted text-sm mb-3" numberOfLines={2}>
                {m.description}
              </Text>
              <Text className="text-[#DC2626] font-mono font-bold text-lg mb-2">
                {formatCountdown(m.countdownEndsAt)}
              </Text>
              <Text className="text-accent font-bold text-2xl mb-3">
                ${m.dollarTarget.toLocaleString()}
              </Text>
              <View className="flex-row gap-2">
                <View className="flex-1 py-2 rounded-xl bg-accent items-center">
                  <Text className="text-black font-bold">Yes</Text>
                </View>
                <View className="flex-1 py-2 rounded-xl bg-white/10 items-center">
                  <Text className="text-white font-bold">No</Text>
                </View>
              </View>
              <View className="flex-row gap-1 mt-3">
                {[1, 2, 3, 4].map((i) => (
                  <View
                    key={i}
                    className={`flex-1 h-1 rounded-full ${i <= m.phase ? "bg-accent" : "bg-white/20"}`}
                  />
                ))}
              </View>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
