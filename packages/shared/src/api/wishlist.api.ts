import type { ApiEnvelope, WishlistItem } from "../types";
import { wishlistMock } from "../mocks/wishlist.mock";

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function getWishlist(): Promise<ApiEnvelope<WishlistItem[]>> {
  await delay(250);
  return { data: wishlistMock };
}
