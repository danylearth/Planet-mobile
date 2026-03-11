import type { ApiEnvelope, Move } from "../types";
import { movesMock } from "../mocks/moves.mock";

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function getMoves(): Promise<ApiEnvelope<Move[]>> {
  await delay(300);
  return { data: movesMock };
}

export async function getMoveById(id: string): Promise<ApiEnvelope<Move | null>> {
  await delay(200);
  const move = movesMock.find((m) => m.id === id) ?? null;
  return { data: move };
}
