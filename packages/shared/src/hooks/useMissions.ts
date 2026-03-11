import { useQuery } from "@tanstack/react-query";
import { getMissions } from "../api/missions.api";

export function useMissions() {
  const query = useQuery({
    queryKey: ["missions"],
    queryFn: () => getMissions().then((r) => r.data),
  });

  return {
    missions: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}
