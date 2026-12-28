import { useApiClient } from '@collector/web-kit';
import { useConfig } from '@/config/config-context';

export function useCatalogueClient() {
  return useApiClient(useConfig().catalogueUrl);
}

export function useFraudClient() {
  return useApiClient(useConfig().fraudUrl);
}
