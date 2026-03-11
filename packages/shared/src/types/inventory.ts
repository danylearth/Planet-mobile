export interface InventoryItem {
  id: string;
  /** Hex color used to derive container background (e.g. light tint) */
  baseColor: string;
  /** Optional remote image URL; mobile may use local require() instead */
  imageUrl?: string;
  name?: string;
}
