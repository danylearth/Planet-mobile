import { useQuery } from "@tanstack/react-query";
import { getMoveById } from "../api/moves.api";

export function useMove(id: string | null) {
  const query = useQuery({
    queryKey: ["move", id],
    queryFn: () => getMoveById(id!).then((r) => r.data),
    enabled: !!id,
  });

  return {
    move: query.data ?? null,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}
