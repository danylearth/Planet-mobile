export type NotificationType = "mission" | "move" | "crew" | "dot" | "system";

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
  actionUrl?: string;
  meta?: Record<string, unknown>;
}
