import { View, Text, ScrollView, Pressable } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMission } from "@planet-earth/shared";

function formatCountdown(iso: string) {
  const end = new Date(iso).getTime();
  const now = Date.now();
  const d = Math.max(0, end - now);
  const h = Math.floor(d / 3600000);
  const m = Math.floor((d % 3600000) / 60000);
  const s = Math.floor((d % 60000) / 1000);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")} Left`;
}

export default function ActiveMissionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { mission, steps, isLoading } = useMission(id ?? null);

  if (!id || isLoading || !mission) {
    return (
      <View className="flex-1 bg-surface items-center justify-center">
        <Text className="text-muted">Loading...</Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-surface">
      <View className="pt-14 px-5 pb-4">
        <Pressable onPress={() => router.back()} className="mb-4">
          <Text className="text-accent text-lg">← Back</Text>
        </Pressable>
        {mission.location && (
          <Text className="text-muted text-sm">{mission.location} · {mission.dateContext}</Text>
        )}
        <Text className="text-white text-2xl font-bold mt-2">{mission.title}</Text>
        <Text className="text-muted text-sm mt-1" numberOfLines={2}>
          {mission.description}
        </Text>
        <View className="mt-4 flex-row items-center gap-2">
          <View className="bg-accent px-2 py-1 rounded">
            <Text className="text-black text-xs font-bold">Active Mission</Text>
          </View>
        </View>
        <Text className="text-accent font-mono font-bold text-3xl mt-4">
          {formatCountdown(mission.countdownEndsAt)}
        </Text>
        <View className="h-2 bg-white/10 rounded-full mt-4 overflow-hidden">
          <View
            className="h-full bg-accent rounded-full"
            style={{ width: `${(mission.phase / 4) * 100}%` }}
          />
        </View>
      </View>
      <ScrollView className="flex-1 px-5 pb-8" showsVerticalScrollIndicator={false}>
        <Text className="text-muted text-sm mb-2">Related</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="scrollbar-hide mb-6">
          {steps.slice(0, 3).map((s) => (
            <Pressable
              key={s.id}
              onPress={() => router.push(`/missions/${id}/steps`)}
              className="w-32 h-20 rounded-xl bg-white/10 mr-3 items-center justify-center"
            >
              <Text className="text-white font-bold">Step {s.order}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </ScrollView>
    </View>
  );
}
