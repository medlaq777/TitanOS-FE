export function formatEventDateTime(iso: string | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString();
}

export function formatEventDateTimeRange(startsAt: string | undefined, endsAt: string | undefined): string {
  const a = formatEventDateTime(startsAt);
  if (!endsAt) return a;
  const b = formatEventDateTime(endsAt);
  if (b === "—") return a;
  return `${a} → ${b}`;
}
