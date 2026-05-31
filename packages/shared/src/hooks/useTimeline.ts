import { useQuery } from "@tanstack/react-query";
import { getTimeline } from "../api/timeline.api";

export function useTimeline(date: string) {
  const query = useQuery({
    queryKey: ["timeline", date],
    queryFn: () => getTimeline(date).then((r) => r.data),
  });

  return {
    timeline: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}
