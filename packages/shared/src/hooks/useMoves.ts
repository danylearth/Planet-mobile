import { useQuery } from "@tanstack/react-query";
import { getMoves } from "../api/moves.api";

export function useMoves() {
  const query = useQuery({
    queryKey: ["moves"],
    queryFn: () => getMoves().then((r) => r.data),
  });

  return {
    moves: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}
