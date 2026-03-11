import { View, Text, TextInput, ScrollView, Pressable, Image } from "react-native";
import { useRouter } from "expo-router";
import { useDOT } from "@planet-earth/shared";
import { useRef, useState } from "react";

export default function DOTChatScreen() {
  const router = useRouter();
  const { messages, sendMessage, isPending, lastSuggestedMoves } = useDOT();
  const [input, setInput] = useState("");
  const scrollRef = useRef<ScrollView>(null);

  const handleSend = () => {
    if (!input.trim()) return;
    sendMessage(input);
    setInput("");
  };

  const suggestedMoves = lastSuggestedMoves ?? [];

  return (
    <View className="flex-1 bg-surface">
      <View className="pt-14 px-5 pb-4 flex-row items-center justify-between">
        <Pressable onPress={() => router.back()}>
          <Text className="text-accent text-lg">← Back</Text>
        </Pressable>
        <Text className="text-white text-xl font-bold">DOT</Text>
        <View className="w-12" />
      </View>
      <ScrollView
        ref={scrollRef}
        className="flex-1 px-5 pb-4"
        showsVerticalScrollIndicator={false}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
      >
        {messages.length === 0 && (
          <View className="py-8 items-center">
            <Text className="text-muted text-center">Ask DOT anything. Missions, loot, next move.</Text>
          </View>
        )}
        {messages.map((msg) => (
          <View
            key={msg.id}
            className={`mb-4 ${msg.role === "player" ? "items-end" : "items-start"}`}
          >
            {msg.role === "player" ? (
              <View className="bg-white/10 rounded-2xl rounded-tr-sm px-4 py-3 max-w-[85%]">
                <Text className="text-white">{msg.content}</Text>
              </View>
            ) : (
              <View className="max-w-[85%]">
                <View className="bg-white/5 rounded-2xl rounded-tl-sm px-4 py-3 border border-white/10">
                  <Text className="text-white font-bold">{msg.content}</Text>
                </View>
                {msg.id === messages[messages.length - 1]?.id && suggestedMoves.length > 0 && (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    className="scrollbar-hide mt-3 -mx-5 px-5"
                  >
                    {suggestedMoves.map((m) => (
                      <Pressable
                        key={m.id}
                        onPress={() => router.push(`/moves/${m.id}`)}
                        className="w-32 mr-3 rounded-xl overflow-hidden"
                      >
                        <Image
                          source={{ uri: m.imageUrl }}
                          className="w-full h-32"
                          resizeMode="cover"
                        />
                        <View className="p-2 bg-[#141414]">
                          <Text className="text-white text-xs font-bold" numberOfLines={1}>
                            {m.name}
                          </Text>
                          <Text className="text-accent text-xs font-bold">
                            ${m.priceUsd.toLocaleString()}
                          </Text>
                        </View>
                      </Pressable>
                    ))}
                  </ScrollView>
                )}
              </View>
            )}
          </View>
        ))}
        {isPending && (
          <View className="items-start mb-4">
            <View className="bg-white/5 rounded-2xl rounded-tl-sm px-4 py-3">
              <Text className="text-muted">DOT is thinking...</Text>
            </View>
          </View>
        )}
      </ScrollView>
      <View className="px-5 pb-8 pt-2 flex-row items-center gap-2 bg-surface border-t border-white/10">
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder="Add text..."
          placeholderTextColor="#999"
          className="flex-1 bg-white/10 rounded-full px-4 py-3 text-white text-base"
          onSubmitEditing={handleSend}
          returnKeyType="send"
        />
        <Pressable
          onPress={handleSend}
          className="w-12 h-12 rounded-full bg-accent items-center justify-center"
        >
          <Text className="text-black font-bold">🎤</Text>
        </Pressable>
      </View>
    </View>
  );
}
