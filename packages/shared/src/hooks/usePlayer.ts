import { useQuery } from "@tanstack/react-query";
import { getPlayer } from "../api/players.api";

const DEFAULT_PLAYER_ID = "p1";

export function usePlayer(id: string | null = DEFAULT_PLAYER_ID) {
  const query = useQuery({
    queryKey: ["player", id],
    queryFn: () => getPlayer(id!).then((r) => r.data),
    enabled: !!id,
  });

  return {
    player: query.data ?? null,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}
