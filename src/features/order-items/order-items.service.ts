import api, { unwrapApiData } from "@/services/api";
import { coerceArray } from "@/lib/coerce-api";
import { OrderItem } from "./order-items.types";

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

/** Maps API `unitPrice` / `subtotal` (decimal currency) to cents. */
export function normalizeOrderItem(raw: unknown): OrderItem {
  const m = raw as Record<string, unknown>;
  const quantity =
    typeof m.quantity === "number" && Number.isFinite(m.quantity) ? Math.max(0, Math.floor(m.quantity)) : 0;

  const unitRaw = m.unitPrice ?? m.unit_price;
  let unitPriceCents = pickFiniteNumber(m.unitPriceCents);
  if (unitPriceCents === undefined && typeof unitRaw === "number" && Number.isFinite(unitRaw)) {
    unitPriceCents = Math.round(unitRaw * 100);
  }
  unitPriceCents = unitPriceCents ?? 0;

  const subRaw = m.subtotal;
  let subtotalCents = pickFiniteNumber(m.subtotalCents);
  if (subtotalCents === undefined && typeof subRaw === "number" && Number.isFinite(subRaw)) {
    subtotalCents = Math.round(subRaw * 100);
  }
  if (subtotalCents === undefined) {
    subtotalCents = quantity * unitPriceCents;
  }

  return {
    _id: pickNonEmptyString(m._id, m.id) ?? "",
    orderId: pickNonEmptyString(m.orderId, m.order_id) ?? "",
    productId: pickNonEmptyString(m.productId, m.product_id) ?? "",
    quantity,
    unitPriceCents,
    subtotalCents,
    createdAt: pickNonEmptyString(m.createdAt, m.created_at),
    updatedAt: pickNonEmptyString(m.updatedAt, m.updated_at),
  };
}

export const orderItemsService = {
  list: async (): Promise<OrderItem[]> => {
    const response = await api.get("/order-items");
    const raw = unwrapApiData<unknown>(response);
    return coerceArray<unknown>(raw).map(normalizeOrderItem);
  },

  getById: async (id: string): Promise<OrderItem> => {
    const response = await api.get(`/order-items/${id}`);
    const raw = unwrapApiData<unknown>(response);
    return normalizeOrderItem(raw);
  },

  create: async (data: Partial<OrderItem>): Promise<OrderItem> => {
    const response = await api.post("/order-items", data);
    const raw = unwrapApiData<unknown>(response);
    return normalizeOrderItem(raw);
  },

  update: async (id: string, data: Partial<OrderItem>): Promise<OrderItem> => {
    const response = await api.put(`/order-items/${id}`, data);
    const raw = unwrapApiData<unknown>(response);
    return normalizeOrderItem(raw);
  },

  remove: async (id: string): Promise<void> => {
    await api.delete(`/order-items/${id}`);
  }
};
