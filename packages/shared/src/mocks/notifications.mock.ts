import type { Notification } from "../types";

export const notificationsMock: Notification[] = [
  {
    id: "n1",
    type: "mission",
    title: "Mission update",
    body: "Race Weekend — 2 days left. You're on phase 2.",
    read: false,
    createdAt: new Date().toISOString(),
    actionUrl: "/missions/m1",
  },
  {
    id: "n2",
    type: "dot",
    title: "DOT",
    body: "Here's your next move: Chronograph Pro is back in stock.",
    read: false,
    createdAt: new Date(Date.now() - 3600000).toISOString(),
    actionUrl: "/moves/mv2",
  },
  {
    id: "n3",
    type: "move",
    title: "Loot",
    body: "SF90 Stradale Experience — track day confirmed for March 9.",
    read: true,
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
];
