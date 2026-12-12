import { formatDate } from '@collector/web-kit';
import type { Alert, AlertRule } from '@/types/alerts';

const RULE_LABELS: Record<AlertRule, string> = {
  VARIATION_BRUTALE: 'Variation brutale du prix',
  PRIX_ANORMAL: 'Prix anormal pour la catégorie',
  CHANGEMENTS_REPETES: 'Changements de prix répétés',
};

interface AlertCardProps {
  alert: Alert;
  isHandling: boolean;
  onHandle: (id: string) => void;
}

export function AlertCard({ alert, isHandling, onHandle }: AlertCardProps) {
  return (
    <article className="card">
      <div className="row">
        <strong className="grow">{RULE_LABELS[alert.rule]}</strong>
        {alert.status === 'OUVERTE' ? (
          <button className="primary" disabled={isHandling} onClick={() => onHandle(alert.id)}>
            Marquer comme traitée
          </button>
        ) : (
          <span className="muted">Traitée par {alert.handledBy}</span>
        )}
      </div>
      <p className="muted">
        Article {alert.articleId} · vendeur {alert.sellerId} · {formatDate(alert.createdAt)}
      </p>
      <dl className="details">
        {Object.entries(alert.details).map(([key, value]) => (
          <div key={key}>
            <dt>{key}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </article>
  );
}
