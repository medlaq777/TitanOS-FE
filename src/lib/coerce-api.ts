



export function coerceArray<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) {
    return payload as T[];
  }
  if (payload && typeof payload === "object") {
    const o = payload as Record<string, unknown>;
    if (Array.isArray(o.items)) {
      return o.items as T[];
    }
    if (Array.isArray(o.results)) {
      return o.results as T[];
    }
    if (Array.isArray(o.data)) {
      return o.data as T[];
    }
  }
  return [];
}
