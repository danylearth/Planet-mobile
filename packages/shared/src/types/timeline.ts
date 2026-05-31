export type TimelineActor = "human" | "agent";

export type TimelineEventKind =
  | "scheduled-task"
  | "scheduled-call"
  | "scheduled-event";

export interface TimelineEvent {
  id: string;
  missionId: string;
  kind: TimelineEventKind;
  title: string;
  startAt: string;
  endAt: string;
  location?: string;
  distanceKm?: number;
}

export interface TimelineAction {
  id: string;
  missionId: string;
  actor: TimelineActor;
  agentName?: string;
  title: string;
  completedAt: string;
}

export interface TimelineMetricPoint {
  t: string;
  intensity: number;
}

export interface TimelineAgentPresence {
  id: string;
  displayName: string;
  avatarUrl?: string;
}

export interface TimelinePayload {
  date: string;
  events: TimelineEvent[];
  actions: TimelineAction[];
  metric: TimelineMetricPoint[];
  activeAgents: TimelineAgentPresence[];
  focusedMissionId?: string;
}
