export interface WishlistItem {
  id: string;
  moveId: string;
  name: string;
  imageUrl: string;
  priceUsd: number;
  priority: number;
  quantity?: number;
  addedAt: string;
}
