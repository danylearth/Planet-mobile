import type { ApiEnvelope, Notification } from "../types";
import { notificationsMock } from "../mocks/notifications.mock";

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function getNotifications(): Promise<ApiEnvelope<Notification[]>> {
  await delay(200);
  return { data: notificationsMock };
}
