import { useQuery } from '@tanstack/react-query';
import { catalogueService } from '@/services/catalogue.service';
import { catalogueKeys } from '@/hooks/queryKeys';
import { useCatalogueClient } from '@/hooks/useServiceClients';

export function useCategories() {
  const http = useCatalogueClient();
  return useQuery({ queryKey: catalogueKeys.categories, queryFn: () => catalogueService.listCategories(http) });
}
