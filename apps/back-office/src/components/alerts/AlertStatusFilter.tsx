import type { AlertStatus } from '@/types/alerts';

export function AlertStatusFilter({ value, onChange }: { value: AlertStatus; onChange: (status: AlertStatus) => void }) {
  return (
    <select value={value} onChange={(event) => onChange(event.target.value as AlertStatus)} aria-label="Statut">
      <option value="OUVERTE">Alertes ouvertes</option>
      <option value="TRAITEE">Alertes traitées</option>
    </select>
  );
}
