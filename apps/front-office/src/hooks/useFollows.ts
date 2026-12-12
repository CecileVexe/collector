import { useQuery } from '@tanstack/react-query';
import { followsService } from '@/services/follows.service';
import { useNotificationClient } from '@/hooks/useServiceClients';

export const followsKey = ['notification', 'follows'] as const;

export function useFollows(enabled: boolean) {
  const http = useNotificationClient();
  return useQuery({ queryKey: followsKey, queryFn: () => followsService.list(http), enabled });
}
