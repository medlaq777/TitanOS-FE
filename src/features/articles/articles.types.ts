


export type ArticleStatus = 'DRAFT' | 'PUBLISHED';

export interface Article {
  _id: string;
  title: string;
  content: string;
  imageUrl?: string;
  status: ArticleStatus;
  publishedAt?: string | null;
  views?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ArticlesState {
  articles: Article[];
  isLoading: boolean;
  error: string | null;
}