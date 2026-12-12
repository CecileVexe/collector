import { useQuery } from '@tanstack/react-query';
import { catalogueService } from '@/services/catalogue.service';
import { catalogueKeys } from '@/hooks/queryKeys';
import { useCatalogueClient } from '@/hooks/useServiceClients';

export function useArticles(categoryId?: string) {
  const http = useCatalogueClient();
  return useQuery({
    queryKey: catalogueKeys.articles(categoryId),
    queryFn: () => catalogueService.listArticles(http, categoryId),
  });
}
