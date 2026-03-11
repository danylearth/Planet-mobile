export interface Player {
  id: string;
  displayName: string;
  handle: string;
  role: string;
  avatarUrl: string;
  portraitUrl?: string;
  supporterBadges: string[];
  supporterValueUsd: number;
  createdAt: string;
}
