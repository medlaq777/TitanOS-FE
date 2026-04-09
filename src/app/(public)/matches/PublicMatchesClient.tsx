"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCalendarDays,
  faChevronRight,
  faClock,
  faFutbol,
  faMapPin,
  faSpinner,
  faTrophy,
} from "@fortawesome/free-solid-svg-icons";
import { Button } from "@/components/ui/button";
import { fetchMatchesPublic } from "@/features/matches/matches.service";
import { fetchTeamPublic } from "@/features/teams/teams.service";
import type { Match, MatchTeamSnippet } from "@/features/matches/matches.types";
import { publicMediaSrc } from "@/lib/media-url";

function byScheduledAsc(a: Match, b: Match) {
  return new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime();
}

function byScheduledDesc(a: Match, b: Match) {
  return new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime();
}

function formatScoreLine(m: Match): string {
  if (m.homeScore != null && m.awayScore != null) {
    return `${m.homeScore} – ${m.awayScore}`;
  }
  if (m.status === "FINISHED" && m.matchScore != null) {
    return `${m.matchScore} goals`;
  }
  return "—";
}

function formatLongDate(d: Date, locale?: string) {
  return d.toLocaleDateString(locale, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function formatShortDate(iso: string, locale?: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(locale, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatTime(iso: string, locale?: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

/** Rows in the schedule table: fixtures that are not live or finished (scheduled / postponed). */
function logoSrc(team?: MatchTeamSnippet): string | null {
  if (!team?.logoUrl) return null;
  return publicMediaSrc(team.logoUrl) ?? team.logoUrl;
}

function teamLabel(team: MatchTeamSnippet | undefined): string {
  return team?.name ?? "Our team";
}

function ScheduleMatchRow({ m, team }: { m: Match; team?: MatchTeamSnippet }) {
  const logo = logoSrc(team);
  return (
    <li className="flex flex-wrap items-center gap-3 border-b border-outline-variant/30 py-4 text-sm last:border-0">
      <div className="min-w-[9rem] text-neutral-500">
        <div className="text-xs uppercase tracking-widest">{formatShortDate(m.scheduledAt)}</div>
        <div className="text-[10px] uppercase tracking-widest text-tertiary">{formatTime(m.scheduledAt)}</div>
      </div>
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} alt="" className="h-9 w-9 shrink-0 rounded object-contain" />
        ) : (
          <div className="h-9 w-9 shrink-0 rounded bg-surface-container-high" />
        )}
        <div className="min-w-0">
          <p className="truncate font-headline font-bold uppercase tracking-tight">
            {teamLabel(team)}{" "}
            <span className="font-normal text-neutral-500">{m.matchLocation === "AWAY" ? "@" : "vs"}</span>{" "}
            {m.opponentName}
          </p>
          <p className="truncate text-[10px] uppercase tracking-widest text-neutral-500">
            {m.type} · {m.matchLocation}
            {m.stadium?.trim() ? ` · ${m.stadium.trim()}` : ""} · {m.matchSaison?.trim() || "—"}
          </p>
        </div>
      </div>
      <div className="shrink-0 text-right">
        <span className="rounded-full border border-primary/35 bg-primary/10 px-2 py-0.5 font-headline text-[10px] font-black uppercase tracking-widest text-primary">
          {m.status}
        </span>
      </div>
      <Button variant="ghost" size="sm" className="shrink-0 uppercase tracking-widest" asChild>
        <Link href={`/matches/${m._id}`}>
          Details <FontAwesomeIcon icon={faChevronRight} className="h-3 w-3" />
        </Link>
      </Button>
    </li>
  );
}

function HighlightCard({ m, team, variant }: { m: Match; team?: MatchTeamSnippet; variant: "result" | "next" }) {
  const logo = logoSrc(team);
  const isResult = variant === "result";
  const eyebrow = isResult ? "Last result" : "Next match";
  const tagline = isResult ? "Most recent full time" : "Coming up";

  return (
    <article
      className={`relative flex h-full flex-col overflow-hidden rounded-2xl border bg-surface-container-low/70 shadow-[0_16px_48px_rgba(0,0,0,0.2)] backdrop-blur-sm ${
        isResult ? "border-tertiary/25" : "border-primary/25"
      }`}
    >
      <div
        className={`h-1 w-full shrink-0 ${
          isResult
            ? "bg-gradient-to-r from-tertiary via-tertiary/60 to-transparent"
            : "bg-gradient-to-r from-primary via-primary/70 to-transparent"
        }`}
        aria-hidden
      />
      <div className="flex flex-1 flex-col p-6 md:p-7">
        <header className="border-b border-outline-variant/20 pb-4">
          <p className="font-headline text-[10px] font-black uppercase tracking-[0.28em] text-primary">{eyebrow}</p>
          <p className="mt-1 text-[10px] uppercase tracking-widest text-neutral-500">{tagline}</p>
        </header>

        <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-start">
          <div
            className={`mx-auto flex h-[5.5rem] w-[5.5rem] shrink-0 items-center justify-center rounded-2xl sm:mx-0 ${
              isResult ? "bg-tertiary/10 ring-1 ring-tertiary/20" : "bg-primary/10 ring-1 ring-primary/25"
            }`}
          >
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logo} alt="" className="h-14 w-14 object-contain" />
            ) : (
              <div className="h-14 w-14 rounded-xl bg-surface-container-high/80" />
            )}
          </div>

          <div className="min-w-0 flex-1 text-center sm:text-left">
            <h2 className="font-headline text-xl font-black uppercase leading-snug tracking-tight text-on-surface md:text-2xl">
              <span className="text-on-surface">{teamLabel(team)}</span>
              <span className="mx-1.5 inline-block align-middle text-sm font-semibold normal-case text-neutral-500">
                {m.matchLocation === "AWAY" ? "@" : "vs"}
              </span>
              <span className="text-on-surface">{m.opponentName}</span>
            </h2>

            {isResult ? (
              <div className="mt-4 flex justify-center sm:justify-start">
                <div className="inline-flex flex-col items-center gap-1 rounded-xl border border-outline-variant/35 bg-black/25 px-5 py-3 sm:items-start">
                  <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-neutral-500">Final score</span>
                  <span className="font-headline text-3xl font-black tabular-nums tracking-tight text-on-surface md:text-4xl">
                    {formatScoreLine(m)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-2">
                <p className="font-body text-sm font-medium leading-snug text-on-surface md:text-base">
                  {formatLongDate(new Date(m.scheduledAt))}
                </p>
                <p className="inline-flex items-center justify-center rounded-lg border border-outline-variant/30 bg-surface-container-high/40 px-3 py-1.5 font-headline text-xs font-bold uppercase tracking-wider text-tertiary sm:inline-flex">
                  <FontAwesomeIcon icon={faClock} className="mr-2 h-3 w-3 opacity-80" aria-hidden />
                  {formatTime(m.scheduledAt)}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap justify-center gap-2 sm:justify-start">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-outline-variant/25 bg-surface-container-high/30 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-neutral-400">
            <FontAwesomeIcon icon={faTrophy} className="h-3 w-3 text-tertiary/90" aria-hidden />
            {m.type}
            {m.matchSaison ? ` · ${m.matchSaison}` : ""}
          </span>
          <span className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-outline-variant/25 bg-surface-container-high/30 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-neutral-400">
            <FontAwesomeIcon icon={faMapPin} className="h-3 w-3 shrink-0 text-tertiary/90" aria-hidden />
            <span className="truncate">
              {m.matchLocation}
              {m.stadium?.trim() ? ` · ${m.stadium.trim()}` : ""}
            </span>
          </span>
          {!isResult ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/10 px-2.5 py-1 font-headline text-[10px] font-black uppercase tracking-wider text-primary">
              <FontAwesomeIcon icon={faClock} className="h-3 w-3 opacity-80" aria-hidden />
              {m.status}
            </span>
          ) : null}
        </div>

        <div className="mt-auto pt-6">
          <Link
            href={`/matches/${m._id}`}
            className={`group flex w-full items-center justify-center gap-2.5 rounded-xl border px-4 py-3.5 font-headline text-[11px] font-black uppercase tracking-[0.18em] transition-colors md:text-xs ${
              isResult
                ? "border-tertiary/35 bg-tertiary/10 text-on-surface hover:border-tertiary/55 hover:bg-tertiary/15"
                : "border-primary/40 bg-primary/10 text-on-surface hover:border-primary/60 hover:bg-primary/15"
            }`}
          >
            <FontAwesomeIcon
              icon={faFutbol}
              className={`h-4 w-4 shrink-0 ${isResult ? "text-tertiary" : "text-primary"}`}
              aria-hidden
            />
            <span>Match centre</span>
            <FontAwesomeIcon
              icon={faChevronRight}
              className="h-3 w-3 shrink-0 text-neutral-500 transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden
            />
          </Link>
        </div>
      </div>
    </article>
  );
}

/** Table: upcoming fixtures only — not live or finished (scheduled + postponed). */
const SCHEDULE_STATUSES = new Set<Match["status"]>(["SCHEDULED", "POSTPONED"]);

type Props = {
  initialMatches: Match[];
  initialError: string | null;
  /** Single instant from the server so first paint matches SSR (avoids hydration mismatch). */
  serverNowIso: string;
  serverTodayLabel: string;
  serverTimeLabel: string;
};

export default function PublicMatchesClient({
  initialMatches,
  initialError,
  serverNowIso,
  serverTodayLabel,
  serverTimeLabel,
}: Props) {
  const [matches, setMatches] = useState<Match[]>(initialMatches);
  const [error, setError] = useState<string | null>(initialError);
  const [loading, setLoading] = useState(false);
  const [teamById, setTeamById] = useState<Record<string, MatchTeamSnippet>>({});

  /** Same instant on server and client for first paint; then moves forward on the client. */
  const [logicNow, setLogicNow] = useState(() => new Date(serverNowIso));
  /** Live clock — starts from server string so HTML matches, then ticks after mount. */
  const [clockLabel, setClockLabel] = useState(serverTimeLabel);

  useEffect(() => {
    setMatches(initialMatches);
    setError(initialError);
  }, [initialMatches, initialError]);

  useEffect(() => {
    const ids = Array.from(
      new Set(
        matches
          .filter(
            (m) =>
              m.teamId &&
              (!m.team || !m.team.name?.trim() || !m.team.logoUrl),
          )
          .map((m) => String(m.teamId))
          .filter(Boolean),
      ),
    );
    if (ids.length === 0) return;
    let cancelled = false;
    void Promise.all(
      ids.map(async (id) => {
        try {
          const t = await fetchTeamPublic(id);
          const snippet: MatchTeamSnippet = {
            _id: t._id,
            name: t.name,
            shortName: t.shortName,
            logoUrl: t.logoUrl
          };
          return { id, snippet };
        } catch {
          return null;
        }
      })
    ).then((rows) => {
      if (cancelled) return;
      const patch: Record<string, MatchTeamSnippet> = {};
      for (const row of rows) {
        if (row?.id && row.snippet) patch[row.id] = row.snippet;
      }
      if (Object.keys(patch).length > 0) {
        setTeamById((prev) => ({ ...prev, ...patch }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [matches]);

  useEffect(() => {
    setLogicNow(new Date());
    const id = setInterval(() => setLogicNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    setClockLabel(serverTimeLabel);
    const tick = () => {
      setClockLabel(
        new Date().toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
      );
    };
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [serverTimeLabel]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchMatchesPublic();
      setMatches(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load matches");
    } finally {
      setLoading(false);
    }
  }, []);

  const { lastFinished, nextMatch, scheduleOnly } = useMemo(() => {
    const finished = matches.filter((m) => m.status === "FINISHED").sort(byScheduledDesc);
    const lastFinished = finished[0] ?? null;

    const upcomingStatuses = new Set<Match["status"]>(["SCHEDULED", "LIVE", "POSTPONED"]);
    const upcoming = matches.filter((m) => upcomingStatuses.has(m.status)).sort(byScheduledAsc);
    const future = upcoming.filter(
      (m) => new Date(m.scheduledAt).getTime() >= logicNow.getTime() - 12 * 60 * 60 * 1000,
    );
    const nextMatch = (future.length ? future : upcoming)[0] ?? null;

    const scheduleOnly = matches.filter((m) => SCHEDULE_STATUSES.has(m.status)).sort(byScheduledAsc);
    return { lastFinished, nextMatch, scheduleOnly };
  }, [matches, logicNow]);

  const resolveTeam = useCallback(
    (m: Match): MatchTeamSnippet | undefined => {
      if (m.team) return m.team;
      if (m.teamId) return teamById[String(m.teamId)];
      return undefined;
    },
    [teamById]
  );

  return (
    <main className="min-h-screen bg-background px-6 pb-20 pt-28 md:px-12">
      <div className="mx-auto max-w-5xl space-y-10">
        <div className="flex items-center gap-3">
          <FontAwesomeIcon icon={faCalendarDays} className="h-8 w-8 text-tertiary" />
          <div>
            <h1 className="font-headline text-4xl font-black uppercase tracking-tighter">Fixtures &amp; results</h1>
            <p className="mt-1 text-sm tracking-wide text-neutral-400">
              Live data from the club API — today, last result, next match, and upcoming fixtures.
            </p>
          </div>
        </div>

        <div className="glass-panel border border-outline-variant/30 bg-gradient-to-br from-primary/10 via-surface-container-low/90 to-tertiary/5 p-6 md:p-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
                <FontAwesomeIcon icon={faCalendarDays} className="h-6 w-6" />
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-widest text-tertiary">Today</p>
                <p className="font-headline text-2xl font-black uppercase tracking-tight md:text-3xl">{serverTodayLabel}</p>
                <p className="mt-1 text-xs uppercase tracking-widest text-neutral-500">{clockLabel}</p>
              </div>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center gap-3 py-8 text-xs uppercase tracking-widest text-neutral-400">
            <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-primary" />
            Refreshing fixtures…
          </div>
        ) : null}

        {error ? (
          <div className="flex flex-wrap items-center gap-3 border border-error/30 bg-error/5 p-4 text-xs uppercase tracking-widest text-error">
            <span>{error}</span>
            <Button size="sm" variant="outline" onClick={() => void load()}>
              Retry
            </Button>
          </div>
        ) : null}

        {!error ? (
          <>
            <div className="grid gap-5 md:grid-cols-2 md:items-stretch md:gap-6">
              {lastFinished ? (
                <HighlightCard m={lastFinished} team={resolveTeam(lastFinished)} variant="result" />
              ) : (
                <div className="flex min-h-[280px] flex-col justify-center rounded-2xl border border-dashed border-outline-variant/35 bg-surface-container-low/40 p-8 text-center md:text-left">
                  <p className="font-headline text-[10px] font-black uppercase tracking-[0.28em] text-primary">Last result</p>
                  <h2 className="font-headline mt-2 text-xl font-black uppercase tracking-tight">No finished matches yet</h2>
                  <p className="mx-auto mt-3 max-w-sm text-xs leading-relaxed text-neutral-500 md:mx-0">
                    When a match is marked full time, the score will appear here.
                  </p>
                </div>
              )}
              {nextMatch ? (
                <HighlightCard m={nextMatch} team={resolveTeam(nextMatch)} variant="next" />
              ) : (
                <div className="flex min-h-[280px] flex-col justify-center rounded-2xl border border-dashed border-outline-variant/35 bg-surface-container-low/40 p-8 text-center md:text-left">
                  <p className="font-headline text-[10px] font-black uppercase tracking-[0.28em] text-primary">Next match</p>
                  <h2 className="font-headline mt-2 text-xl font-black uppercase tracking-tight">No upcoming fixtures</h2>
                  <p className="mx-auto mt-3 max-w-sm text-xs leading-relaxed text-neutral-500 md:mx-0">
                    New fixtures will show here when scheduled.
                  </p>
                </div>
              )}
            </div>

            <div className="glass-panel border border-outline-variant/30 bg-surface-container-low/80 p-6 md:p-8">
              <h2 className="font-headline text-2xl font-black uppercase tracking-tight">Fixture schedule</h2>
              <p className="mt-1 text-xs uppercase tracking-widest text-neutral-500">
                Scheduled or postponed fixtures only — not live or full time — open a row for details.
              </p>
              {scheduleOnly.length === 0 ? (
                <p className="mt-8 text-xs uppercase tracking-widest text-neutral-500">No scheduled fixtures.</p>
              ) : (
                <ul className="mt-6 divide-y divide-outline-variant/30">
                  {scheduleOnly.map((m) => (
                    <ScheduleMatchRow key={m._id} m={m} team={resolveTeam(m)} />
                  ))}
                </ul>
              )}
            </div>
          </>
        ) : null}
      </div>
    </main>
  );
}
