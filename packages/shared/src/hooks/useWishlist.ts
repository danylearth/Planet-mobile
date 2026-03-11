import { useQuery } from "@tanstack/react-query";
import { getWishlist } from "../api/wishlist.api";

export function useWishlist() {
  const query = useQuery({
    queryKey: ["wishlist"],
    queryFn: () => getWishlist().then((r) => r.data),
  });

  return {
    wishlist: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}
