const key = (userId: string) => `titanos_profile_avatar_${userId}`;

export function getStoredProfileAvatar(userId: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(key(userId));
  } catch {
    return null;
  }
}

export function setStoredProfileAvatar(userId: string, dataUrl: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key(userId), dataUrl);
  } catch {

  }
}

export function clearStoredProfileAvatar(userId: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(key(userId));
  } catch {

  }
}
