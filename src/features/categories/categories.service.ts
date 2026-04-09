import api, { unwrapApiData } from "@/services/api";
import { coerceArray } from "@/lib/coerce-api";
import { Category } from "./categories.types";

function pickNonEmptyString(...vals: unknown[]): string | undefined {
  for (const v of vals) {
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return undefined;
}

function pickBoolean(...vals: unknown[]): boolean | undefined {
  for (const v of vals) {
    if (typeof v === "boolean") return v;
  }
  return undefined;
}

export function normalizeCategory(raw: unknown): Category {
  const m = raw as Record<string, unknown>;
  const isActive = pickBoolean(m.isActive, m.is_active);
  return {
    _id: pickNonEmptyString(m._id, m.id) ?? "",
    name: String(m.name ?? ""),
    description: pickNonEmptyString(m.description),
    isActive: isActive !== false,
    createdAt: pickNonEmptyString(m.createdAt, m.created_at),
    updatedAt: pickNonEmptyString(m.updatedAt, m.updated_at)
  };
}

export type CategoryWriteInput = {
  name: string;
  description?: string;
  isActive?: boolean;
};

function buildCreateBody(data: CategoryWriteInput): Record<string, unknown> {
  return {
    name: data.name,
    description: data.description ?? "",
    isActive: data.isActive !== false
  };
}

function buildUpdateBody(data: Partial<CategoryWriteInput>): Record<string, unknown> {
  const o: Record<string, unknown> = {};
  if (data.name !== undefined) o.name = data.name;
  if (data.description !== undefined) o.description = data.description;
  if (data.isActive !== undefined) o.isActive = data.isActive;
  return o;
}

export const categoriesService = {
  list: async (): Promise<Category[]> => {
    const response = await api.get("/categories");
    const raw = unwrapApiData<unknown>(response);
    return coerceArray<unknown>(raw).map(normalizeCategory);
  },

  getById: async (id: string): Promise<Category> => {
    const response = await api.get(`/categories/${id}`);
    const raw = unwrapApiData<unknown>(response);
    return normalizeCategory(raw);
  },

  create: async (data: CategoryWriteInput): Promise<Category> => {
    const response = await api.post("/categories", buildCreateBody(data));
    const raw = unwrapApiData<unknown>(response);
    return normalizeCategory(raw);
  },

  update: async (id: string, data: Partial<CategoryWriteInput>): Promise<Category> => {
    const response = await api.put(`/categories/${id}`, buildUpdateBody(data));
    const raw = unwrapApiData<unknown>(response);
    return normalizeCategory(raw);
  },

  remove: async (id: string): Promise<void> => {
    await api.delete(`/categories/${id}`);
  }
};
