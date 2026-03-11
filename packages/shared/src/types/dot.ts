export type DOTMessageRole = "player" | "dot";

export interface DOTMessage {
  id: string;
  role: DOTMessageRole;
  content: string;
  createdAt: string;
  suggestedMoveIds?: string[];
}

export interface DOTConverseResponse {
  message: DOTMessage;
  suggestedMoves?: { id: string; name: string; imageUrl: string; priceUsd: number }[];
}
