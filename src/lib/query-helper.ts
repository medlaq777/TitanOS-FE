export interface ListQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  order?: "asc" | "desc";
  filters?: Record<string, string | number | boolean | null | undefined>;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: PaginationMeta;
}

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;

export function buildQueryString(params?: ListQueryParams): string {
  if (!params) return "";

  const searchParams = new URLSearchParams();

  if (params.page && params.page > 0) {
    searchParams.set("page", String(params.page));
  }

  if (params.limit && params.limit > 0) {
    searchParams.set("limit", String(params.limit));
  }

  if (params.search?.trim()) {
    searchParams.set("search", params.search.trim());
  }

  if (params.sortBy?.trim()) {
    searchParams.set("sortBy", params.sortBy.trim());
  }

  if (params.order) {
    searchParams.set("order", params.order);
  }

  if (params.filters) {
    for (const [key, value] of Object.entries(params.filters)) {
      if (value === undefined || value === null || value === "") continue;
      searchParams.set(key, String(value));
    }
  }

  const query = searchParams.toString();
  return query ? `?${query}` : "";
}

interface RawPagination {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
}

function toArray<T>(input: unknown): T[] {
  if (Array.isArray(input)) {
    return input as T[];
  }
  return [];
}

function toNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export function normalizePaginatedResult<T>(
payload: unknown,
fallbackPage = DEFAULT_PAGE,
fallbackLimit = DEFAULT_LIMIT)
: PaginatedResult<T> {
  if (Array.isArray(payload)) {
    const items = payload as T[];
    return {
      items,
      pagination: {
        page: fallbackPage,
        limit: fallbackLimit,
        total: items.length,
        totalPages: 1
      }
    };
  }

  if (!payload || typeof payload !== "object") {
    return {
      items: [],
      pagination: {
        page: fallbackPage,
        limit: fallbackLimit,
        total: 0,
        totalPages: 0
      }
    };
  }

  const record = payload as Record<string, unknown>;
  const rawItems = record.items ?? record.data ?? record.results;
  const paginationRecord = (record.pagination ?? record.meta ?? {}) as RawPagination;
  const items = toArray<T>(rawItems);

  const page = toNumber(record.page ?? paginationRecord.page, fallbackPage);
  const limit = toNumber(record.limit ?? paginationRecord.limit, fallbackLimit);
  const total = toNumber(record.total ?? paginationRecord.total, items.length);
  const totalPages = toNumber(record.totalPages ?? paginationRecord.totalPages, Math.max(1, Math.ceil(total / Math.max(limit, 1))));

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages
    }
  };
}
