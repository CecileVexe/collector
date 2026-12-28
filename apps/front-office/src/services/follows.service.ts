import type { HttpClient } from '@collector/web-kit';
import type { Follow } from '@/types/follows';

export const followsService = {
  list: (http: HttpClient) => http.get<Follow[]>('/follows'),
  follow: (http: HttpClient, articleId: string) => http.put<void>(`/follows/${articleId}`),
  unfollow: (http: HttpClient, articleId: string) => http.delete(`/follows/${articleId}`),
};
