export interface Category {
  id: string;
  name: string;
}

export interface Article {
  id: string;
  title: string;
  description: string;
  price: number;
  sellerId: string;
  categoryId: string;
  createdAt: string;
}

export interface CreateArticleInput {
  title: string;
  description: string;
  price: number;
  categoryId: string;
}
