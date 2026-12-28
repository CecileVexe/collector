export const catalogueKeys = {
  categories: ['catalogue', 'categories'] as const,
  articles: (categoryId?: string) => ['catalogue', 'articles', categoryId ?? 'toutes'] as const,
  allArticles: ['catalogue', 'articles'] as const,
};
