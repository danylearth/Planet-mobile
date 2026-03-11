import type { WishlistItem } from "../types";

export const wishlistMock: WishlistItem[] = [
  {
    id: "w1",
    moveId: "mv1",
    name: "SF90 Stradale Experience",
    imageUrl: "https://images.unsplash.com/photo-1583121274602-3e2820c69888?w=400",
    priceUsd: 8500,
    priority: 1,
    quantity: 1,
    addedAt: "2026-02-01T12:00:00Z",
  },
  {
    id: "w2",
    moveId: "mv2",
    name: "Chronograph Pro",
    imageUrl: "https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=400",
    priceUsd: 18500,
    priority: 2,
    addedAt: "2026-02-10T09:00:00Z",
  },
  {
    id: "w3",
    moveId: "mv3",
    name: "GG Marmont Bag",
    imageUrl: "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=400",
    priceUsd: 2490,
    priority: 3,
    addedAt: "2026-02-15T14:00:00Z",
  },
];
