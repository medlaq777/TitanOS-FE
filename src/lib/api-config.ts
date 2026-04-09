/**
 * Single source of truth for the public TitanOS API base URL (browser + server).
 * Set `NEXT_PUBLIC_API_URL` in `.env.local`, e.g. `http://localhost:3001` or your deployed API.
 */
export function getPublicApiBaseUrl(): string {
  const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");
  if (!base) {
    throw new Error(
      "NEXT_PUBLIC_API_URL is not set. Add it to .env.local so the frontend calls your TitanOS API (not this Next.js host).",
    );
  }
  return base;
}

/** Returns the base URL or `null` if unset — use when you must avoid throwing (e.g. optional UI). */
export function tryPublicApiBaseUrl(): string | null {
  const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");
  return base || null;
}
