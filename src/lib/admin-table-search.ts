
export function matchesAdminSearch(
query: string,
...fields: Array<string | number | undefined | null | boolean>)
: boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return fields.some((f) => f != null && String(f).toLowerCase().includes(q));
}
