import { useQuery } from '@tanstack/react-query';
import { useNotificationClient } from '@/hooks/useServiceClients';
import { notificationsService } from '@/services/notifications.service';

export function useNotifications() {
  const http = useNotificationClient();
  return useQuery({
    queryKey: ['notification', 'notifications'],
    queryFn: () => notificationsService.list(http),
    refetchInterval: 10_000,
  });
}
