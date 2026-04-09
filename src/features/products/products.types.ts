export interface Product {
  _id: string;
  name: string;
  slug?: string;
  description?: string;

  priceCents: number;
  currency?: string;
  categoryId?: string;

  stock?: number;
  imageUrl?: string;
  isPublished?: boolean;
  createdAt?: string;
  updatedAt?: string;
}
