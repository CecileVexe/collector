import type { HttpClient } from '@collector/web-kit';
import type { Notification, Preferences } from '@/types/notifications';

export const notificationsService = {
  list: (http: HttpClient) => http.get<Notification[]>('/notifications'),
  getPreferences: (http: HttpClient) => http.get<Preferences>('/preferences'),
  updatePreferences: (http: HttpClient, preferences: Preferences) => http.put<Preferences>('/preferences', preferences),
};
