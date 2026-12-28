import { useMutation, useQueryClient } from '@tanstack/react-query';
import { followsService } from '@/services/follows.service';
import { followsKey } from '@/hooks/useFollows';
import { useNotificationClient } from '@/hooks/useServiceClients';

export function useToggleFollow() {
  const http = useNotificationClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ articleId, follow }: { articleId: string; follow: boolean }) =>
      follow ? followsService.follow(http, articleId) : followsService.unfollow(http, articleId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: followsKey }),
  });
}
