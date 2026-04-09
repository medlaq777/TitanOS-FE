import { fetchMatchesPublic } from "@/features/matches/matches.service";
import type { Match } from "@/features/matches/matches.types";
import PublicMatchesClient from "./PublicMatchesClient";

/** Always run on the server and hit the API — never a stale static snapshot of the list. */
export const dynamic = "force-dynamic";

export default async function PublicMatchesPage() {
  const serverAt = new Date();
  const serverNowIso = serverAt.toISOString();
  const serverTodayLabel = serverAt.toLocaleDateString(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const serverTimeLabel = serverAt.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  let initialMatches: Match[] = [];
  let initialError: string | null = null;
  try {
    initialMatches = await fetchMatchesPublic();
  } catch (e) {
    initialError = e instanceof Error ? e.message : "Failed to load matches";
  }
  return (
    <PublicMatchesClient
      initialMatches={initialMatches}
      initialError={initialError}
      serverNowIso={serverNowIso}
      serverTodayLabel={serverTodayLabel}
      serverTimeLabel={serverTimeLabel}
    />
  );
}
