"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faFutbol, faMapPin, faSpinner } from "@fortawesome/free-solid-svg-icons";
import { fetchMatchPublic } from "@/features/matches/matches.service";
import { fetchTeamPublic } from "@/features/teams/teams.service";
import type { Match, MatchTeamSnippet } from "@/features/matches/matches.types";
import { getApiErrorMessage } from "@/services/api";
import { publicMediaSrc } from "@/lib/media-url";

function logoSrc(team?: MatchTeamSnippet): string | null {
  if (!team?.logoUrl) return null;
  return publicMediaSrc(team.logoUrl) ?? team.logoUrl;
}

function teamLabel(team: MatchTeamSnippet | undefined): string {
  return team?.name?.trim() || "Our team";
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

function formatKickoff(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(undefined, {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
  });
}

function venueSecondary(m: Match): string | null {
  const parts = [m.stadium, m.city, m.country].filter(
    (x): x is string => typeof x === "string" && x.trim().length > 0,
  );
  return parts.length ? parts.join(" · ") : null;
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-b border-outline-variant/20 py-4 last:border-b-0">
      <p className="text-[10px] uppercase tracking-widest text-neutral-600">{label}</p>
      <p className="mt-1 font-medium tracking-wide text-on-surface">{value}</p>
    </div>
  );
}

export default function PublicMatchDetailPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
  const [match, setMatch] = useState<Match | null>(null);
  const [club, setClub] = useState<MatchTeamSnippet | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setMatch(null);
    setError(null);
    setLoading(true);
    let cancelled = false;
    void (async () => {
      try {
        const data = await fetchMatchPublic(id);
        if (!cancelled) setMatch(data);
      } catch (e) {
        if (!cancelled) setError(getApiErrorMessage(e, "Match not found"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (!match) {
      setClub(undefined);
      return;
    }
    const needPublicTeam =
      match.teamId &&
      (!match.team || !match.team.name?.trim() || !match.team.logoUrl);
    if (!needPublicTeam) {
      setClub(match.team);
      return;
    }
    let cancelled = false;
    void fetchTeamPublic(String(match.teamId))
      .then((t) => {
        if (cancelled) return;
        setClub({
          _id: t._id,
          name: t.name,
          shortName: t.shortName,
          logoUrl: t.logoUrl,
        });
      })
      .catch(() => {
        if (!cancelled) setClub(match.team);
      });
    return () => {
      cancelled = true;
    };
  }, [match]);

  const homeTeam = club ?? match?.team;
  const crest = logoSrc(homeTeam);
  const opponent = match?.opponentName?.trim() || "TBC";
  const headline =
    match?.matchLocation === "AWAY" ? (
      <>
        <span className="text-neutral-500">@</span> {opponent}
      </>
    ) : (
      <>
        <span className="text-neutral-500">vs</span> {opponent}
      </>
    );

  const showScore =
    match &&
    (match.status === "LIVE" ||
      match.status === "FINISHED" ||
      (match.homeScore != null && match.awayScore != null));

  return (
    <main className="min-h-screen bg-background px-6 pb-20 pt-28 md:px-12">
      <div className="mx-auto max-w-3xl space-y-8">
        <Link
          href="/matches"
          className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-neutral-500 hover:text-primary"
        >
          <FontAwesomeIcon icon={faArrowLeft} className="h-3 w-3" />
          All matches
        </Link>

        {loading ? (
          <div className="flex items-center gap-3 py-16 text-xs uppercase tracking-widest text-neutral-400">
            <FontAwesomeIcon icon={faSpinner} className="h-5 w-5 animate-spin text-primary" />
            Loading…
          </div>
        ) : null}
        {error ? (
          <div className="border border-error/30 bg-error/5 p-4 text-xs uppercase tracking-widest text-error">
            {error}
          </div>
        ) : null}

        {match && !loading ? (
          <div className="glass-panel space-y-6 border border-outline-variant/30 bg-surface-container-low/80 p-8">
            <div className="flex flex-wrap items-start gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-outline-variant/30 bg-surface-container-high/60">
                {crest ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={crest} alt="" className="h-14 w-14 object-contain" />
                ) : (
                  <FontAwesomeIcon icon={faFutbol} className="h-8 w-8 text-primary" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <span className="inline-flex rounded-full border border-primary/35 bg-primary/10 px-2.5 py-0.5 font-headline text-[10px] font-black uppercase tracking-widest text-primary">
                  {match.status}
                </span>
                <h1 className="mt-2 font-headline text-2xl font-black uppercase tracking-tight text-on-surface sm:text-3xl">
                  <span className="text-on-surface">{teamLabel(homeTeam)}</span>{" "}
                  <span className="font-semibold normal-case text-neutral-500">{headline}</span>
                </h1>
              </div>
            </div>

            {showScore ? (
              <div className="rounded-xl border border-outline-variant/35 bg-black/20 px-5 py-4">
                <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-neutral-500">Score</p>
                <p className="mt-1 font-headline text-3xl font-black tabular-nums text-on-surface">
                  {formatScoreLine(match)}
                </p>
                {match.homeScore != null && match.awayScore != null ? (
                  <p className="mt-2 text-[10px] uppercase tracking-widest text-neutral-500">
                    Home {match.homeScore} · Away {match.awayScore}
                  </p>
                ) : null}
              </div>
            ) : null}

            <div className="rounded-xl border border-outline-variant/25 bg-surface-container-high/20">
              <DetailRow label="Kickoff" value={formatKickoff(match.scheduledAt)} />
              {match.matchTime?.trim() ? (
                <DetailRow label="Listed time" value={match.matchTime.trim()} />
              ) : null}
              <DetailRow label="Competition" value={match.type} />
              <div className="border-b border-outline-variant/20 py-4 last:border-b-0">
                <p className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-neutral-600">
                  <FontAwesomeIcon icon={faMapPin} className="h-3 w-3 text-tertiary" aria-hidden />
                  Venue
                </p>
                <p className="mt-1 font-medium tracking-wide text-on-surface">{match.matchLocation}</p>
                {venueSecondary(match) ? (
                  <p className="mt-1 text-sm text-on-surface-variant">{venueSecondary(match)}</p>
                ) : null}
              </div>
              <DetailRow label="Season" value={match.matchSaison?.trim() || "—"} />
              {typeof match.attendance === "number" && Number.isFinite(match.attendance) ? (
                <DetailRow
                  label="Attendance"
                  value={match.attendance.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                />
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </main>
  );
}
