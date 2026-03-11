import { useCallback, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { converse } from "../api/dot.api";
import type { DOTMessage } from "../types";

export function useDOT() {
  const [messages, setMessages] = useState<DOTMessage[]>([]);

  const mutation = useMutation({
    mutationFn: (prompt: string) => converse(prompt),
    onSuccess: (data) => {
      setMessages((prev) => [...prev, data.message]);
    },
  });

  const sendMessage = useCallback(
    (content: string) => {
      if (!content.trim()) return;
      const playerMessage: DOTMessage = {
        id: `player-${Date.now()}`,
        role: "player",
        content: content.trim(),
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, playerMessage]);
      mutation.mutate(content.trim());
    },
    [mutation]
  );

  return {
    messages,
    sendMessage,
    isPending: mutation.isPending,
    lastSuggestedMoves: mutation.data?.suggestedMoves,
  };
}
