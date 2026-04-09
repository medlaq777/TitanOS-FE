"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faFutbol } from "@fortawesome/free-solid-svg-icons";
import { fetchMatchesPublic } from "@/features/matches/matches.service";
import { teamsService } from "@/features/teams/teams.service";
import type { Match, MatchTeamSnippet, MatchType } from "@/features/matches/matches.types";
import type { Team } from "@/features/teams/teams.types";
import { publicMediaSrc } from "@/lib/media-url";

const COMP_LABEL: Record<MatchType, string> = {
  LEAGUE: "League",
  CUP: "Cup",
  FRIENDLY: "Friendly",
  TOURNAMENT: "Tournament",
  OTHER: "Other",
};

function nextUpcoming(matches: Match[]): Match | null {
  const active = matches.filter((m) => m.status === "SCHEDULED" || m.status === "LIVE" || m.status === "POSTPONED");
  const sorted = [...active].sort(
    (a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime()
  );
  return sorted[0] ?? null;
}

function teamToSnippet(t: Team): MatchTeamSnippet {
  return {
    _id: t._id,
    name: t.name,
    shortName: t.shortName,
    logoUrl: t.logoUrl,
  };
}

function crestImageSrc(logoUrl?: string): string {
  const via = publicMediaSrc(logoUrl);
  if (via) return via;
  const raw = logoUrl?.trim();
  if (raw && (raw.startsWith("http://") || raw.startsWith("https://"))) return raw;
  return "/logo.png";
}

function OpponentBadge({ name }: { name: string }) {
  const letter = name.trim().slice(0, 1).toUpperCase() || "?";
  return (
    <div
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-outline-variant/45 bg-gradient-to-br from-surface-container-high to-surface-container-low font-headline text-base font-black text-on-surface shadow-inner"
      aria-hidden
    >
      {letter}
    </div>
  );
}

export function HomeMatchTeaser() {
  const [next, setNext] = useState<Match | null>(null);
  const [fetchedClub, setFetchedClub] = useState<MatchTeamSnippet | null>(null);

  useEffect(() => {
    let cancelled = false;
    void fetchMatchesPublic()
      .then((rows) => {
        if (!cancelled) setNext(nextUpcoming(rows));
      })
      .catch(() => {
        if (!cancelled) setNext(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!next?.teamId || next.team) {
      setFetchedClub(null);
      return;
    }
    let cancelled = false;
    void teamsService
      .getById(next.teamId)
      .then((t) => {
        if (!cancelled) setFetchedClub(teamToSnippet(t));
      })
      .catch(() => {
        if (!cancelled) setFetchedClub(null);
      });
    return () => {
      cancelled = true;
    };
  }, [next?.teamId, next?.team?._id]);

  const club = next?.team ?? fetchedClub;

  const dateLine = next
    ? new Date(next.scheduledAt).toLocaleString(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "Upcoming schedule";

  const metaLine = useMemo(() => {
    if (!next) return "";
    const venue =
      next.matchLocation === "AWAY"
        ? "Away"
        : next.matchLocation === "NEUTRAL"
          ? "Neutral venue"
          : "Home";
    const parts = [COMP_LABEL[next.type], venue, next.matchSaison].filter(Boolean);
    return parts.join(" · ");
  }, [next]);

  const crestSrc = crestImageSrc(club?.logoUrl);
  const clubLine = club?.shortName?.trim() || club?.name?.trim() || "Our team";

  return (
    <Link
      href="/matches"
      className="glass-panel flex items-stretch justify-between gap-3 border border-white/10 bg-surface-container-highest/95 p-3 shadow-[0_0_20px_rgba(229,62,62,0.2)] backdrop-blur-md transition-colors hover:border-primary/30 sm:gap-4 sm:p-4"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
        <div className="flex shrink-0 flex-col items-center gap-1.5">
          <span className="text-[8px] font-bold uppercase tracking-[0.18em] text-primary/95">{clubLine}</span>
          <div className="relative h-14 w-14 overflow-hidden rounded-full border-2 border-primary/45 bg-surface-container-low shadow-[0_0_18px_rgba(229,62,62,0.25)]">
            <img
              src={crestSrc}
              alt={club ? `${club.name} logo` : "Club logo"}
              className="h-full w-full object-cover"
              width={56}
              height={56}
            />
          </div>
        </div>

        <div className="h-auto min-h-[3.5rem] w-px shrink-0 self-center bg-outline-variant/35 sm:min-h-[4rem]" />

        <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
          <div className="min-w-0 flex-1">
            {next ? (
              <>
                <div className="mb-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="text-[9px] font-black uppercase tracking-widest text-primary sm:text-[10px]">
                    {next.matchLocation === "AWAY" ? "@" : "vs"}
                  </span>
                  {next.status === "LIVE" ? (
                    <span className="rounded border border-emerald-500/40 bg-emerald-500/15 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider text-emerald-300">
                      Live
                    </span>
                  ) : null}
                  <span className="text-[9px] font-bold uppercase tracking-widest text-on-surface-variant sm:text-[10px]">
                    Next fixture
                  </span>
                </div>
                <p className="truncate font-headline text-sm font-black uppercase tracking-tight text-on-surface sm:text-base">
                  {next.opponentName}
                </p>
                {metaLine ? (
                  <p className="mt-0.5 truncate text-[10px] font-semibold uppercase tracking-wide text-on-surface-variant/90">
                    {metaLine}
                  </p>
                ) : null}
                <p className="mt-0.5 text-[9px] font-bold uppercase tracking-widest text-neutral-500 sm:text-[10px]">
                  {dateLine}
                </p>
              </>
            ) : (
              <>
                <p className="text-[9px] font-bold uppercase tracking-widest text-on-surface-variant sm:text-[10px]">
                  No upcoming match loaded
                </p>
                <p className="truncate font-headline text-sm font-black uppercase tracking-tight sm:text-base">
                  View fixtures
                </p>
                <p className="mt-0.5 text-[9px] font-bold uppercase tracking-widest text-neutral-500 sm:text-[10px]">
                  Full schedule on the matches page
                </p>
              </>
            )}
          </div>
          {next ? <OpponentBadge name={next.opponentName} /> : null}
        </div>
      </div>

      <div className="flex shrink-0 items-center pl-1">
        <FontAwesomeIcon icon={faFutbol} className="h-6 w-6 text-primary sm:h-7 sm:w-7" aria-hidden />
      </div>
    </Link>
  );
}
