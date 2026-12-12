import { useApiClient } from '@collector/web-kit';
import { useConfig } from '@/config/config-context';

export function useCatalogueClient() {
  return useApiClient(useConfig().catalogueUrl);
}

export function useNotificationClient() {
  return useApiClient(useConfig().notificationUrl);
}
