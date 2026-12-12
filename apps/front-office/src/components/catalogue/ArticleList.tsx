import { EmptyState } from '@collector/web-kit';
import { FollowButton } from '@/components/follows/FollowButton';
import type { CurrentUser } from '@/hooks/useCurrentUser';
import type { Article, Category } from '@/types/catalogue';
import { ArticleCard } from '@/components/catalogue/ArticleCard';
import { PriceForm } from '@/components/catalogue/PriceForm';

interface ArticleListProps {
  articles: Article[];
  categories: Category[];
  currentUser?: CurrentUser;
  followedIds: Set<string>;
}

export function ArticleList({ articles, categories, currentUser, followedIds }: ArticleListProps) {
  if (articles.length === 0) {
    return <EmptyState message="Aucun article en vente." />;
  }
  const categoryName = (id: string) => categories.find((category) => category.id === id)?.name;

  return (
    <>
      {articles.map((article) => {
        const isOwner = article.sellerId === currentUser?.id;
        return (
          <ArticleCard
            key={article.id}
            article={article}
            categoryName={categoryName(article.categoryId)}
            actions={
              currentUser &&
              (isOwner ? (
                <PriceForm articleId={article.id} />
              ) : (
                <FollowButton articleId={article.id} isFollowed={followedIds.has(article.id)} />
              ))
            }
          />
        );
      })}
    </>
  );
}
