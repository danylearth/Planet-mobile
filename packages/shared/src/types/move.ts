export interface Move {
  id: string;
  name: string;
  brandHandle: string;
  brandName: string;
  brandLogoUrl?: string;
  priceUsd: number;
  imageUrl: string;
  imageUrls: string[];
  description?: string;
  missionId?: string;
  accentColor?: string;
}
