import type { Mission } from "../types";

const now = new Date();
const inTwoDays = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);
const inFiveDays = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000);

export const missionsMock: Mission[] = [
  {
    id: "m1",
    title: "Race Weekend",
    description: "Complete the Ferrari experience. Track day, gear, and after-party.",
    deadline: inTwoDays.toISOString(),
    countdownEndsAt: inTwoDays.toISOString(),
    dollarTarget: 12500,
    phase: 2,
    isActive: true,
    location: "Monza",
    dateContext: "March 8–10, 2026",
    imageUrl: "https://images.unsplash.com/photo-1558618047-3c8c76ca7d13?w=800",
    relatedMoveIds: ["mv1", "mv2"],
  },
  {
    id: "m2",
    title: "Lifelong Dream",
    description: "Achieve a lifelong dream. From aspiration to concrete steps.",
    deadline: inFiveDays.toISOString(),
    countdownEndsAt: inFiveDays.toISOString(),
    dollarTarget: 50000,
    phase: 1,
    isActive: false,
    imageUrl: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800",
    relatedMoveIds: ["mv3"],
  },
  {
    id: "m3",
    title: "Summer Capsule",
    description: "Curate your summer wardrobe. One bag, one watch, one scent.",
    deadline: inFiveDays.toISOString(),
    countdownEndsAt: inFiveDays.toISOString(),
    dollarTarget: 8500,
    phase: 3,
    isActive: true,
    imageUrl: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800",
    relatedMoveIds: ["mv2", "mv4"],
  },
];
