import type { HttpClient } from '@collector/web-kit';
import type { Article, Category, CreateArticleInput } from '@/types/catalogue';

export const catalogueService = {
  listCategories: (http: HttpClient) => http.get<Category[]>('/categories'),
  listArticles: (http: HttpClient, categoryId?: string) =>
    http.get<Article[]>(categoryId ? `/articles?categoryId=${encodeURIComponent(categoryId)}` : '/articles'),
  createArticle: (http: HttpClient, input: CreateArticleInput) => http.post<Article>('/articles', input),
  changePrice: (http: HttpClient, articleId: string, price: number) =>
    http.patch<Article>(`/articles/${articleId}/price`, { price }),
};
