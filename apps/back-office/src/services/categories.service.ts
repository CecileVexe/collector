import type { HttpClient } from '@collector/web-kit';
import type { Category } from '@/types/categories';

export const categoriesService = {
  list: (http: HttpClient) => http.get<Category[]>('/categories'),
  create: (http: HttpClient, name: string) => http.post<Category>('/categories', { name }),
  rename: (http: HttpClient, id: string, name: string) => http.patch<Category>(`/categories/${id}`, { name }),
};
