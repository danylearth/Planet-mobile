import type { TeamMember } from "../types";

export const teamMembersMock: TeamMember[] = [
  {
    id: "tm1",
    displayName: "Danyl",
    avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=96&h=96&fit=crop&crop=face",
    role: "owner",
    isOnline: true,
  },
  {
    id: "tm2",
    displayName: "Maya",
    avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=96&h=96&fit=crop&crop=face",
    role: "collaborator",
    isOnline: true,
  },
  {
    id: "tm3",
    displayName: "Kai",
    avatarUrl: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=96&h=96&fit=crop&crop=face",
    role: "collaborator",
    isOnline: false,
  },
];
