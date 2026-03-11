import { useQuery } from "@tanstack/react-query";
import { getMissionById, getMissionSteps } from "../api/missions.api";

export function useMission(id: string | null) {
  const missionQuery = useQuery({
    queryKey: ["mission", id],
    queryFn: () => getMissionById(id!).then((r) => r.data),
    enabled: !!id,
  });

  const stepsQuery = useQuery({
    queryKey: ["missionSteps", id],
    queryFn: () => getMissionSteps(id!).then((r) => r.data),
    enabled: !!id,
  });

  return {
    mission: missionQuery.data ?? null,
    steps: stepsQuery.data ?? [],
    isLoading: missionQuery.isLoading,
    isError: missionQuery.isError,
    refetch: missionQuery.refetch,
    stepsLoading: stepsQuery.isLoading,
    refetchSteps: stepsQuery.refetch,
  };
}
