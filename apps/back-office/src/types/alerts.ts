export type AlertRule = 'VARIATION_BRUTALE' | 'PRIX_ANORMAL' | 'CHANGEMENTS_REPETES';
export type AlertStatus = 'OUVERTE' | 'TRAITEE';

export interface Alert {
  id: string;
  articleId: string;
  sellerId: string;
  rule: AlertRule;
  details: Record<string, number>;
  status: AlertStatus;
  createdAt: string;
  handledAt: string | null;
  handledBy: string | null;
}
