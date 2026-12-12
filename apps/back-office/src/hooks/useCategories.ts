import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCatalogueClient } from '@/hooks/useServiceClients';
import { categoriesService } from '@/services/categories.service';

export const categoriesKey = ['catalogue', 'categories'] as const;

export function useCategories() {
  const http = useCatalogueClient();
  return useQuery({ queryKey: categoriesKey, queryFn: () => categoriesService.list(http) });
}

export function useCreateCategory() {
  const http = useCatalogueClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => categoriesService.create(http, name),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: categoriesKey }),
  });
}

export function useRenameCategory() {
  const http = useCatalogueClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => categoriesService.rename(http, id, name),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: categoriesKey }),
  });
}
