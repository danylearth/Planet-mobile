import { useQuery } from "@tanstack/react-query";
import { getNotifications } from "../api/notifications.api";

export function useNotifications() {
  const query = useQuery({
    queryKey: ["notifications"],
    queryFn: () => getNotifications().then((r) => r.data),
  });

  return {
    notifications: query.data ?? [],
    unreadCount: (query.data ?? []).filter((n) => !n.read).length,
    isLoading: query.isLoading,
    refetch: query.refetch,
  };
}
