import { View, Text, ScrollView, Pressable } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useMission } from "@planet-earth/shared";

export default function MissionStepsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { mission, steps, isLoading } = useMission(id ?? null);

  if (!id || isLoading) {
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
        <Text className="text-white text-2xl font-bold">Steps</Text>
        <Text className="text-muted text-sm">{mission?.title}</Text>
      </View>
      <ScrollView className="flex-1 px-5 pb-8" showsVerticalScrollIndicator={false}>
        {steps.map((step, i) => (
          <View key={step.id} className="flex-row mb-6">
            <View className="items-center mr-4">
              <View
                className={`w-10 h-10 rounded-full items-center justify-center ${
                  step.completed ? "bg-accent" : "bg-white/20"
                }`}
              >
                <Text
                  className={`font-bold ${step.completed ? "text-black" : "text-white"}`}
                >
                  {String(step.order).padStart(2, "0")}
                </Text>
              </View>
              {i < steps.length - 1 && (
                <View
                  className={`w-0.5 flex-1 mt-1 min-h-[24px] ${
                    step.completed ? "bg-accent" : "bg-white/20"
                  }`}
                />
              )}
            </View>
            <View className="flex-1 pb-6">
              <Text className="text-white font-bold text-lg">{step.title}</Text>
              {step.meetingContext && (
                <View className="flex-row items-center mt-2 gap-2">
                  <Text className="text-muted text-sm">
                    {step.meetingContext.time} · ${step.meetingContext.costUsd.toLocaleString()}
                  </Text>
                </View>
              )}
              {step.subTasks.map((t) => (
                <View key={t.id} className="flex-row items-center mt-2 gap-2">
                  <View
                    className={`w-4 h-4 rounded ${
                      t.completed ? "bg-accent" : "border border-white/40"
                    }`}
                  />
                  <Text className={`text-sm ${t.completed ? "text-muted" : "text-white"}`}>
                    {t.title}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
