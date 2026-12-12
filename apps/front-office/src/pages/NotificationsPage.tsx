import { ErrorMessage, Loader } from '@collector/web-kit';
import { EmailPreferenceToggle } from '@/components/notifications/EmailPreferenceToggle';
import { NotificationList } from '@/components/notifications/NotificationList';
import { useNotifications } from '@/hooks/useNotifications';

export function NotificationsPage() {
  const notifications = useNotifications();
  return (
    <section>
      <h2>Mes notifications</h2>
      <EmailPreferenceToggle />
      <ErrorMessage error={notifications.error} />
      {notifications.isPending ? <Loader /> : <NotificationList notifications={notifications.data ?? []} />}
    </section>
  );
}
