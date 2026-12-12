import { useSearchParams } from 'react-router';
import { EmptyState, ErrorMessage, Loader } from '@collector/web-kit';
import { AlertCard } from '@/components/alerts/AlertCard';
import { AlertStatusFilter } from '@/components/alerts/AlertStatusFilter';
import { useAlerts, useMarkAlertHandled } from '@/hooks/useAlerts';
import type { AlertStatus } from '@/types/alerts';

export function AlertsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const status: AlertStatus = searchParams.get('statut') === 'TRAITEE' ? 'TRAITEE' : 'OUVERTE';
  const alerts = useAlerts(status);
  const markHandled = useMarkAlertHandled();

  return (
    <section>
      <h2>Alertes anti-fraude</h2>
      <div className="toolbar">
        <AlertStatusFilter value={status} onChange={(value) => setSearchParams({ statut: value })} />
      </div>
      <ErrorMessage error={alerts.error ?? markHandled.error} />
      {alerts.isPending && <Loader />}
      {alerts.data?.length === 0 && <EmptyState message="Aucune alerte." />}
      {alerts.data?.map((alert) => (
        <AlertCard
          key={alert.id}
          alert={alert}
          isHandling={markHandled.isPending && markHandled.variables === alert.id}
          onHandle={(id) => markHandled.mutate(id)}
        />
      ))}
    </section>
  );
}
