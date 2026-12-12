import type { ReactNode } from 'react';
import { formatPrice } from '@collector/web-kit';
import type { Article } from '@/types/catalogue';

interface ArticleCardProps {
  article: Article;
  categoryName?: string;
  actions?: ReactNode;
}

export function ArticleCard({ article, categoryName, actions }: ArticleCardProps) {
  return (
    <article className="card">
      <div className="row">
        <strong className="grow">{article.title}</strong>
        <span>{formatPrice(article.price)}</span>
      </div>
      <p className="muted">
        {categoryName}
        {article.description && ` – ${article.description}`}
      </p>
      {actions && <div className="row">{actions}</div>}
    </article>
  );
}
