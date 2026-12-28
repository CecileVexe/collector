import type { HttpClient } from '@collector/web-kit';
import type { Alert, AlertStatus } from '@/types/alerts';

export const alertsService = {
  list: (http: HttpClient, status: AlertStatus) => http.get<Alert[]>(`/alerts?status=${status}`),
  markHandled: (http: HttpClient, id: string) => http.patch<Alert>(`/alerts/${id}`, { status: 'TRAITEE' }),
};
