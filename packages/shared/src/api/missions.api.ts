import type { ApiEnvelope, Mission, MissionStep } from "../types";
import { missionsMock } from "../mocks/missions.mock";
import { missionStepsMock } from "../mocks/mission-steps.mock";

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function getMissions(): Promise<ApiEnvelope<Mission[]>> {
  await delay(300);
  return { data: missionsMock };
}

export async function getMissionById(id: string): Promise<ApiEnvelope<Mission | null>> {
  await delay(200);
  const mission = missionsMock.find((m) => m.id === id) ?? null;
  return { data: mission };
}

export async function getMissionSteps(missionId: string): Promise<ApiEnvelope<MissionStep[]>> {
  await delay(250);
  const steps = missionStepsMock.filter((s) => s.missionId === missionId);
  return { data: steps };
}
