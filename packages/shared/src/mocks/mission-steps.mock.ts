import type { MissionStep } from "../types";

export const missionStepsMock: MissionStep[] = [
  {
    id: "ms1",
    missionId: "m1",
    order: 1,
    title: "Achieve a lifelong dream",
    completed: true,
    subTasks: [
      { id: "st1", title: "Book track day", completed: true },
      { id: "st2", title: "Confirm gear", completed: true },
    ],
    meetingContext: {
      avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100",
      time: "09:00",
      costUsd: 8500,
    },
  },
  {
    id: "ms2",
    missionId: "m1",
    order: 2,
    title: "Buy Bag",
    completed: false,
    subTasks: [
      { id: "st3", title: "Chronograph Pro", completed: false, productThumbnailUrl: "https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=80" },
    ],
  },
  {
    id: "ms3",
    missionId: "m1",
    order: 3,
    title: "Watch film",
    completed: false,
    subTasks: [],
  },
  {
    id: "ms4",
    missionId: "m1",
    order: 4,
    title: "After-party",
    completed: false,
    subTasks: [],
  },
];
