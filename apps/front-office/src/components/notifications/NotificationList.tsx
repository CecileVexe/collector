import { EmptyState, formatDate, formatPrice } from '@collector/web-kit';
import type { Notification } from '@/types/notifications';

export function NotificationList({ notifications }: { notifications: Notification[] }) {
  if (notifications.length === 0) {
    return <EmptyState message="Aucune notification." />;
  }
  return (
    <ul className="plain-list">
      {notifications.map((notification) => (
        <li className="card" key={notification.id}>
          Le prix d’un article suivi est passé de {formatPrice(notification.oldPrice)} à{' '}
          {formatPrice(notification.newPrice)}
          <div className="muted">
            {formatDate(notification.createdAt)}
            {notification.emailSent && ' · email envoyé'}
          </div>
        </li>
      ))}
    </ul>
  );
}
