export interface OrderItem {
  _id: string;
  orderId: string;
  productId: string;
  quantity: number;
  unitPriceCents: number;
  /** Line total in cents (from API `subtotal` or qty × unit). */
  subtotalCents: number;
  createdAt?: string;
  updatedAt?: string;
}
