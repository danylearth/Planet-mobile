export type MissionPhase = 1 | 2 | 3 | 4;

export interface Mission {
  id: string;
  title: string;
  description: string;
  deadline: string;
  countdownEndsAt: string;
  dollarTarget: number;
  phase: MissionPhase;
  isActive: boolean;
  location?: string;
  dateContext?: string;
  imageUrl?: string;
  relatedMoveIds: string[];
}

export interface MissionStep {
  id: string;
  missionId: string;
  order: number;
  title: string;
  completed: boolean;
  subTasks: MissionSubTask[];
  meetingContext?: {
    avatarUrl: string;
    time: string;
    costUsd: number;
  };
}

export interface MissionSubTask {
  id: string;
  title: string;
  completed: boolean;
  productThumbnailUrl?: string;
}

export type CanvasNodeKind = "widget" | "map";

export interface CanvasNode {
  id: string;
  kind: CanvasNodeKind;
  title: string;
  prefix?: string;
  badgeCount?: number;
  href?: string;
  position: { x: number; y: number };
  mapImage?: string;
}

export interface CanvasEdge {
  id: string;
  source: string;
  target: string;
  style?: "solid" | "dashed";
}

export interface Canvas {
  id: string;
  missionId: string;
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  deadlineAt: string;
  budgetRemaining: number;
  budgetCurrency: string;
}
