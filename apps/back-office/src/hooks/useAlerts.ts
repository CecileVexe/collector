import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useFraudClient } from '@/hooks/useServiceClients';
import { alertsService } from '@/services/alerts.service';
import type { AlertStatus } from '@/types/alerts';

const alertsKey = ['fraud', 'alerts'] as const;

export function useAlerts(status: AlertStatus) {
  const http = useFraudClient();
  return useQuery({
    queryKey: [...alertsKey, status],
    queryFn: () => alertsService.list(http, status),
    refetchInterval: 10_000,
  });
}

export function useMarkAlertHandled() {
  const http = useFraudClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => alertsService.markHandled(http, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: alertsKey }),
  });
}
