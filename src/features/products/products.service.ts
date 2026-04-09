import api, { unwrapApiData } from "@/services/api";
import { coerceArray } from "@/lib/coerce-api";
import { Product } from "./products.types";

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





export function normalizeProduct(raw: unknown): Product {
  const m = raw as Record<string, unknown>;

  const priceCents =
  pickFiniteNumber(m.priceCents) ?? (
  typeof m.price === "number" && Number.isFinite(m.price) ? Math.round(m.price * 100) : undefined) ??
  0;

  const stock = pickFiniteNumber(m.stockQuantity, m.stock, m.stock_quantity);

  return {
    _id: pickNonEmptyString(m._id, m.id) ?? "",
    name: String(m.name ?? ""),
    slug: pickNonEmptyString(m.slug),
    description: pickNonEmptyString(m.description),
    priceCents,
    currency: pickNonEmptyString(m.currency) ?? "EUR",
    categoryId: pickNonEmptyString(m.categoryId, m.category_id),
    stock,
    imageUrl: pickNonEmptyString(m.imageUrl, m.image_url),
    isPublished: typeof m.isPublished === "boolean" ? m.isPublished : true,
    createdAt: pickNonEmptyString(m.createdAt, m.created_at),
    updatedAt: pickNonEmptyString(m.updatedAt, m.updated_at)
  };
}


export type ProductWriteInput = {
  name: string;
  description?: string;
  priceCents: number;
  currency?: string;
  categoryId?: string;
  stock?: number;
  isPublished?: boolean;
  imageUrl?: string;
};

function buildCreateBody(data: ProductWriteInput): Record<string, unknown> {
  return {
    categoryId: data.categoryId ?? "",
    name: data.name,
    description: data.description ?? "",
    price: data.priceCents / 100,
    stockQuantity: data.stock ?? 0,
    imageUrl: data.imageUrl ?? ""
  };
}

function buildUpdateBody(data: Partial<ProductWriteInput>): Record<string, unknown> {
  const o: Record<string, unknown> = {};
  if (data.name !== undefined) o.name = data.name;
  if (data.description !== undefined) o.description = data.description;
  if (data.priceCents !== undefined) o.price = data.priceCents / 100;
  if (data.categoryId !== undefined) o.categoryId = data.categoryId;
  if (data.stock !== undefined) o.stockQuantity = data.stock;
  if (data.imageUrl !== undefined) o.imageUrl = data.imageUrl;
  return o;
}

export const productsService = {
  list: async (): Promise<Product[]> => {
    const response = await api.get("/products");
    const raw = unwrapApiData<unknown>(response);
    return coerceArray<unknown>(raw).map(normalizeProduct);
  },

  getById: async (id: string): Promise<Product> => {
    const response = await api.get(`/products/${id}`);
    const raw = unwrapApiData<unknown>(response);
    return normalizeProduct(raw);
  },

  create: async (data: ProductWriteInput): Promise<Product> => {
    const response = await api.post("/products", buildCreateBody(data));
    const raw = unwrapApiData<unknown>(response);
    return normalizeProduct(raw);
  },

  update: async (id: string, data: Partial<ProductWriteInput>): Promise<Product> => {
    const response = await api.put(`/products/${id}`, buildUpdateBody(data));
    const raw = unwrapApiData<unknown>(response);
    return normalizeProduct(raw);
  },

  remove: async (id: string): Promise<void> => {
    await api.delete(`/products/${id}`);
  }
};
