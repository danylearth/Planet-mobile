import type { Canvas } from "../types";

const deadline = new Date(Date.now() + (12 * 3600 + 12 * 60 + 11) * 1000).toISOString();

export const canvasMock: Canvas = {
  id: "c1",
  missionId: "m1",
  deadlineAt: deadline,
  budgetRemaining: 10000,
  budgetCurrency: "USD",
  objective: "Film a cinematic race weekend experience at Monza — crew, gear, and content locked by Friday",
  nodes: [
    {
      id: "video-direction",
      kind: "widget",
      prefix: "Finde a",
      title: "Video Direction",
      badgeCount: 4,
      href: "/brain/search?role=director",
      position: { x: -520, y: -160 },
    },
    {
      id: "camera-operator",
      kind: "widget",
      prefix: "Finde a",
      title: "Camera Operator",
      href: "/brain/search?role=camera-operator",
      position: { x: -520, y: 100 },
    },
    {
      id: "location",
      kind: "map",
      prefix: "Finde a",
      title: "Location",
      href: "/missions/m1/location",
      position: { x: 0, y: 0 },
      mapImage: "https://images.unsplash.com/photo-1524661135-423995f22d0b?auto=format&fit=crop&w=600&q=80",
    },
    {
      id: "equipment",
      kind: "widget",
      prefix: "Finde a",
      title: "Equipment",
      badgeCount: 4,
      href: "/wishlist?cat=equipment",
      position: { x: 520, y: 40 },
    },
  ],
  edges: [
    { id: "e1", source: "video-direction", target: "location", style: "dashed" },
    { id: "e2", source: "camera-operator", target: "location", style: "dashed" },
    { id: "e3", source: "location", target: "equipment", style: "dashed" },
  ],
};
