import type { DOTConverseResponse, DOTMessage } from "../types";
import { movesMock } from "../mocks/moves.mock";

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

const MOCK_RESPONSES = [
  "Here's your next move. Chronograph Pro fits your Race Weekend mission — phase 2.",
  "Mission update: 2 days left. You're on track. Want to see loot that counts toward your target?",
  "Loot incoming. I surfaced three moves tied to your active missions.",
];

export async function converse(prompt: string): Promise<DOTConverseResponse> {
  await delay(600);
  const index = Math.min(prompt.length % MOCK_RESPONSES.length, MOCK_RESPONSES.length - 1);
  const content: string = MOCK_RESPONSES[index] ?? MOCK_RESPONSES[0] ?? "";
  const message: DOTMessage = {
    id: `dot-${Date.now()}`,
    role: "dot",
    content,
    createdAt: new Date().toISOString(),
    suggestedMoveIds: movesMock.slice(0, 2).map((m) => m.id),
  };
  const suggestedMoves = movesMock.slice(0, 2).map((m) => ({
    id: m.id,
    name: m.name,
    imageUrl: m.imageUrl,
    priceUsd: m.priceUsd,
  }));
  return { message, suggestedMoves };
}
