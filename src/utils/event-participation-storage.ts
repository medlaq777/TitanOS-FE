const key = (userId: string) => `titanos_event_participation_${userId}`;

export function getParticipatingEventIds(userId: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(key(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((x): x is string => typeof x === "string" && x.trim().length > 0);
  } catch {
    return [];
  }
}

export function isParticipatingInEvent(userId: string, eventId: string): boolean {
  return getParticipatingEventIds(userId).includes(eventId);
}

export function addParticipatingEvent(userId: string, eventId: string): void {
  if (typeof window === "undefined") return;
  const ids = new Set(getParticipatingEventIds(userId));
  ids.add(eventId);
  try {
    localStorage.setItem(key(userId), JSON.stringify(Array.from(ids)));
  } catch {
    // ignore quota/storage errors in UI helper
  }
}
