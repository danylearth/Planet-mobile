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
