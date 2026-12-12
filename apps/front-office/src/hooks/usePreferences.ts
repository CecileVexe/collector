import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNotificationClient } from '@/hooks/useServiceClients';
import { notificationsService } from '@/services/notifications.service';
import type { Preferences } from '@/types/notifications';

const preferencesKey = ['notification', 'preferences'] as const;

export function usePreferences() {
  const http = useNotificationClient();
  return useQuery({ queryKey: preferencesKey, queryFn: () => notificationsService.getPreferences(http) });
}

export function useUpdatePreferences() {
  const http = useNotificationClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (preferences: Preferences) => notificationsService.updatePreferences(http, preferences),
    onSuccess: (preferences) => queryClient.setQueryData(preferencesKey, preferences),
  });
}
