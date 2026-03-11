import type { ApiEnvelope, Player } from "../types";
import { playersMock } from "../mocks/players.mock";

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function getPlayer(id: string): Promise<ApiEnvelope<Player | null>> {
  await delay(200);
  const player = playersMock.find((p) => p.id === id) ?? null;
  return { data: player };
}
