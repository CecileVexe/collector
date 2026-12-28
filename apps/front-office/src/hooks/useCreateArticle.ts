import { useMutation, useQueryClient } from '@tanstack/react-query';
import { catalogueService } from '@/services/catalogue.service';
import type { CreateArticleInput } from '@/types/catalogue';
import { catalogueKeys } from '@/hooks/queryKeys';
import { useCatalogueClient } from '@/hooks/useServiceClients';

export function useCreateArticle() {
  const http = useCatalogueClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateArticleInput) => catalogueService.createArticle(http, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: catalogueKeys.allArticles }),
  });
}
