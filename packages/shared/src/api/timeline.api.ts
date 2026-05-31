import type { ApiEnvelope, TimelinePayload } from "../types";
import { mockTimelineFor } from "../mocks/timeline.mock";

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function getTimeline(date: string): Promise<ApiEnvelope<TimelinePayload>> {
  await delay(180);
  return { data: mockTimelineFor(date) };
}
