import { useSearchParams } from 'react-router';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { ErrorMessage, Loader } from '@collector/web-kit';
import { useFollows } from '@/hooks/useFollows';
import { ArticleList } from '@/components/catalogue/ArticleList';
import { CategoryFilter } from '@/components/catalogue/CategoryFilter';
import { useArticles } from '@/hooks/useArticles';
import { useCategories } from '@/hooks/useCategories';

export function CataloguePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const categoryId = searchParams.get('categorie') ?? '';
  const currentUser = useCurrentUser();
  const categories = useCategories();
  const articles = useArticles(categoryId || undefined);
  const follows = useFollows(Boolean(currentUser));

  return (
    <section>
      <h2>Catalogue</h2>
      <div className="toolbar">
        <CategoryFilter
          categories={categories.data ?? []}
          value={categoryId}
          onChange={(value) => setSearchParams(value ? { categorie: value } : {})}
        />
      </div>
      <ErrorMessage error={articles.error ?? categories.error} />
      {articles.isPending ? (
        <Loader />
      ) : (
        <ArticleList
          articles={articles.data ?? []}
          categories={categories.data ?? []}
          currentUser={currentUser}
          followedIds={new Set((follows.data ?? []).map((follow) => follow.articleId))}
        />
      )}
    </section>
  );
}
