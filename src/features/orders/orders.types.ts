
export type OrderStatus = "PENDING" | "PAID" | "SHIPPED" | "CANCELLED";

export interface OrderLineItem {
  productName: string;
  quantity: number;
}

export interface Order {
  _id: string;
  userId: string;
  status: OrderStatus;

  totalCents: number;
  currency?: string;

  placedAt?: string;
  createdAt?: string;
  updatedAt?: string;

  /** From API `shippingAddress`. */
  shippingAddress?: string;
  /** From API `paymentMethod`. */
  paymentMethod?: string;

  lineItems?: OrderLineItem[];
}
