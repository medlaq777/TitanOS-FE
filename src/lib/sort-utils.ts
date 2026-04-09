
export function compareText(a: string | undefined | null, b: string | undefined | null): number {
  const sa = (a ?? "").trim().toLowerCase();
  const sb = (b ?? "").trim().toLowerCase();
  if (sa < sb) return -1;
  if (sa > sb) return 1;
  return 0;
}

export function compareNum(a: number | undefined | null, b: number | undefined | null): number {
  const na = typeof a === "number" && Number.isFinite(a) ? a : 0;
  const nb = typeof b === "number" && Number.isFinite(b) ? b : 0;
  return na - nb;
}

export function compareBool(a: boolean | undefined | null, b: boolean | undefined | null): number {
  return (a === true ? 1 : 0) - (b === true ? 1 : 0);
}


export function compareIsoDate(a: string | undefined | null, b: string | undefined | null): number {
  const ta = a ? Date.parse(a) : NaN;
  const tb = b ? Date.parse(b) : NaN;
  const na = Number.isFinite(ta) ? ta : Number.POSITIVE_INFINITY;
  const nb = Number.isFinite(tb) ? tb : Number.POSITIVE_INFINITY;
  return na - nb;
}

export type SortDirection = "asc" | "desc";





export function sortRows<T>(
rows: T[],
sortKey: string | null,
dir: SortDirection,
comparators: Record<string, (a: T, b: T) => number>)
: T[] {
  if (!sortKey || !comparators[sortKey]) return [...rows];
  const cmp = comparators[sortKey];
  const mult = dir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => mult * cmp(a, b));
}
