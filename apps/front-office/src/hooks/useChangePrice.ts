import { useMutation, useQueryClient } from '@tanstack/react-query';
import { catalogueService } from '@/services/catalogue.service';
import { catalogueKeys } from '@/hooks/queryKeys';
import { useCatalogueClient } from '@/hooks/useServiceClients';

export function useChangePrice() {
  const http = useCatalogueClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ articleId, price }: { articleId: string; price: number }) =>
      catalogueService.changePrice(http, articleId, price),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: catalogueKeys.allArticles }),
  });
}
