import api, { unwrapApiData } from "@/services/api";
import { coerceArray } from "@/lib/coerce-api";
import { Order, OrderStatus } from "./orders.types";

function pickNonEmptyString(...vals: unknown[]): string | undefined {
  for (const v of vals) {
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return undefined;
}

function pickFiniteNumber(...vals: unknown[]): number | undefined {
  for (const v of vals) {
    if (typeof v === "number" && Number.isFinite(v)) return v;
  }
  return undefined;
}

function asIsoString(v: unknown): string | undefined {
  if (v == null) return undefined;
  if (typeof v === "string" && v.trim()) return v.trim();
  if (typeof v === "number" && Number.isFinite(v)) return new Date(v).toISOString();
  if (v instanceof Date && !Number.isNaN(v.getTime())) return v.toISOString();
  return undefined;
}

function normalizeOrderStatus(raw: unknown): OrderStatus {
  const s = pickNonEmptyString(raw)?.toUpperCase();
  if (s === "PENDING" || s === "PAID" || s === "SHIPPED" || s === "CANCELLED") return s;
  if (s === "FULFILLED" || s === "REFUNDED") return "SHIPPED";
  return "PENDING";
}


export function normalizeOrder(raw: unknown): Order {
  const m = raw as Record<string, unknown>;

  const totalCents =
  pickFiniteNumber(m.totalCents) ?? (
  typeof m.totalAmount === "number" && Number.isFinite(m.totalAmount) ?
  Math.round(m.totalAmount * 100) :
  undefined) ??
  0;

  const placedAt =
  asIsoString(m.placedAt) ??
  asIsoString(m.orderDate) ??
  asIsoString(m.order_date);

  let userId = pickNonEmptyString(m.userId, m.user_id);
  if (!userId && m.user && typeof m.user === "object") {
    const u = m.user as Record<string, unknown>;
    userId = pickNonEmptyString(u._id, u.id);
  }

  let lineItems: Order["lineItems"];
  const rawItems = m.lineItems;
  if (Array.isArray(rawItems)) {
    lineItems = rawItems.
    map((row) => {
      const r = row as Record<string, unknown>;
      const productName = pickNonEmptyString(r.productName, r.product_name) ?? "";
      const q = pickFiniteNumber(r.quantity as number) ?? 1;
      if (!productName) return null;
      return { productName, quantity: q > 0 ? q : 1 };
    }).
    filter((x): x is NonNullable<typeof x> => x != null);
    if (lineItems.length === 0) lineItems = undefined;
  }

  return {
    _id: pickNonEmptyString(m._id, m.id) ?? "",
    userId: userId ?? "",
    status: normalizeOrderStatus(m.status),
    totalCents,
    currency: pickNonEmptyString(m.currency) ?? "EUR",
    placedAt,
    createdAt: pickNonEmptyString(m.createdAt, m.created_at),
    updatedAt: pickNonEmptyString(m.updatedAt, m.updated_at),
    shippingAddress: pickNonEmptyString(m.shippingAddress, m.shipping_address),
    paymentMethod: pickNonEmptyString(m.paymentMethod, m.payment_method),
    lineItems
  };
}

export type OrderWriteInput = {
  userId: string;
  status: OrderStatus;
  totalCents: number;
  currency?: string;
  orderDate?: string;
  shippingAddress?: string;
  paymentMethod?: string;
};

function buildCreateBody(data: OrderWriteInput): Record<string, unknown> {
  return {
    userId: data.userId,
    totalAmount: data.totalCents / 100,
    orderDate: data.orderDate ?? new Date().toISOString(),
    shippingAddress: data.shippingAddress ?? "",
    status: data.status,
    paymentMethod: data.paymentMethod ?? "card"
  };
}

function buildUpdateBody(data: Partial<OrderWriteInput>): Record<string, unknown> {
  const o: Record<string, unknown> = {};
  if (data.userId !== undefined) o.userId = data.userId;
  if (data.status !== undefined) o.status = data.status;
  if (data.totalCents !== undefined) o.totalAmount = data.totalCents / 100;
  if (data.orderDate !== undefined) o.orderDate = data.orderDate;
  if (data.shippingAddress !== undefined) o.shippingAddress = data.shippingAddress;
  if (data.paymentMethod !== undefined) o.paymentMethod = data.paymentMethod;
  return o;
}

export const ordersService = {
  list: async (): Promise<Order[]> => {
    const response = await api.get("/orders");
    const raw = unwrapApiData<unknown>(response);
    return coerceArray<unknown>(raw).map(normalizeOrder);
  },

  listMine: async (): Promise<Order[]> => {
    const response = await api.get("/orders/me");
    const raw = unwrapApiData<unknown>(response);
    return coerceArray<unknown>(raw).map(normalizeOrder);
  },

  getById: async (id: string): Promise<Order> => {
    const response = await api.get(`/orders/${id}`);
    const raw = unwrapApiData<unknown>(response);
    return normalizeOrder(raw);
  },

  create: async (data: OrderWriteInput): Promise<Order> => {
    const response = await api.post("/orders", buildCreateBody(data));
    const raw = unwrapApiData<unknown>(response);
    return normalizeOrder(raw);
  },

  update: async (id: string, data: Partial<OrderWriteInput>): Promise<Order> => {
    const response = await api.put(`/orders/${id}`, buildUpdateBody(data));
    const raw = unwrapApiData<unknown>(response);
    return normalizeOrder(raw);
  },

  remove: async (id: string): Promise<void> => {
    await api.delete(`/orders/${id}`);
  }
};
