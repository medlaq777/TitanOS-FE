import { getPublicApiBaseUrl } from "@/lib/api-config";
import api from "@/services/api";
import { unwrapApiData } from "@/services/api";
import { coerceArray } from "@/lib/coerce-api";
import { Match, MatchLocation, MatchStatus, MatchTeamSnippet, MatchType } from "./matches.types";

const API_STATUSES: MatchStatus[] = ["SCHEDULED", "LIVE", "FINISHED", "CANCELLED", "POSTPONED"];

const MATCH_TYPES: MatchType[] = ["LEAGUE", "CUP", "FRIENDLY", "TOURNAMENT", "OTHER"];

function isMatchType(s: string): s is MatchType {
  return MATCH_TYPES.includes(s as MatchType);
}

function parseLegacyPipeCompetition(encoded: string): { type: string; side: "HOME" | "AWAY" } | null {
  const parts = encoded.split("|");
  if (parts.length !== 2) return null;
  const t = parts[0];
  const s = parts[1];
  if (t === "LEAGUE" || t === "CUP" || t === "FRIENDLY" || t === "TOURNAMENT" || t === "OTHER") {
    if (s === "HOME" || s === "AWAY") return { type: t, side: s };
  }
  return null;
}

function pickString(...vals: unknown[]): string | undefined {
  for (const v of vals) {
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return undefined;
}

function pickFiniteNumberLoose(...vals: unknown[]): number | undefined {
  for (const v of vals) {
    if (typeof v === "number" && Number.isFinite(v)) return v;
  }
  return undefined;
}

function asIsoString(v: unknown): string | undefined {
  if (v == null) return undefined;
  if (typeof v === "string" && v.trim()) return v.trim();
  if (typeof v === "number" && Number.isFinite(v)) return new Date(v).toISOString();
  if (v instanceof Date && !Number.isNaN(v.getTime())) return v.toISOString();
  return undefined;
}

function normalizeStatus(raw: unknown): MatchStatus {
  const s = String(raw ?? "").toUpperCase();
  if (API_STATUSES.includes(s as MatchStatus)) return s as MatchStatus;
  return "SCHEDULED";
}

function normalizeMatchLocation(raw: unknown, legacySide?: "HOME" | "AWAY"): MatchLocation {
  const locStr = String(raw ?? "").toUpperCase();
  if (locStr === "HOME" || locStr === "AWAY" || locStr === "NEUTRAL") {
    return locStr as MatchLocation;
  }
  const v = String(raw ?? "").toLowerCase();
  if (v.includes("away")) return "AWAY";
  if (v.includes("neutral")) return "NEUTRAL";
  if (legacySide === "AWAY") return "AWAY";
  return "HOME";
}

export function normalizeMatch(raw: unknown): Match {
  const m = raw as Record<string, unknown>;
  const opponentName = String(m.matchOpponent ?? m.opponentName ?? m.opponent ?? "");
  const scheduledAt = asIsoString(m.matchDate) ?? asIsoString(m.scheduledAt) ?? new Date().toISOString();

  const compStr = String(m.matchCompetition ?? m.competition ?? "");
  const pipe = parseLegacyPipeCompetition(compStr);
  let type: MatchType = "LEAGUE";
  if (pipe && isMatchType(pipe.type)) {
    type = pipe.type;
  } else if (isMatchType(compStr)) {
    type = compStr;
  }

  const matchLocation = normalizeMatchLocation(m.matchLocation ?? m.venue, pipe?.side);

  const teamRaw = m.team;
  let teamSnippet: MatchTeamSnippet | undefined;
  const teamId =
    typeof teamRaw === "string"
      ? teamRaw
      : teamRaw && typeof teamRaw === "object" && teamRaw !== null && "_id" in teamRaw
        ? String((teamRaw as { _id: unknown })._id)
        : undefined;

  if (teamRaw && typeof teamRaw === "object" && teamRaw !== null && "_id" in teamRaw) {
    const tr = teamRaw as Record<string, unknown>;
    teamSnippet = {
      _id: String(tr._id ?? ""),
      name: String(tr.name ?? ""),
      shortName: typeof tr.shortName === "string" ? tr.shortName : undefined,
      logoUrl: typeof tr.logoUrl === "string" ? tr.logoUrl : undefined,
    };
  }

  const matchScore = typeof m.matchScore === "number" && Number.isFinite(m.matchScore) ? m.matchScore : undefined;
  const homeScore =
    typeof m.homeScore === "number" && Number.isFinite(m.homeScore) ? m.homeScore : undefined;
  const awayScore =
    typeof m.awayScore === "number" && Number.isFinite(m.awayScore) ? m.awayScore : undefined;
  const matchTime = typeof m.matchTime === "string" ? m.matchTime : undefined;
  const matchSaison = typeof m.matchSaison === "string" ? m.matchSaison : undefined;

  const city = pickString(m.matchCity, m.city);
  const country = pickString(m.matchCountry, m.country);
  const stadium = pickString(m.matchStadium, m.stadium);
  const attendance = pickFiniteNumberLoose(m.matchAttendance, m.attendance);

  return {
    _id: String(m._id ?? ""),
    teamId: teamId ?? teamSnippet?._id,
    team: teamSnippet,
    opponentName,
    type,
    matchLocation,
    scheduledAt,
    matchTime,
    matchSaison,
    matchScore,
    homeScore,
    awayScore,
    city,
    country,
    stadium,
    attendance,
    status: normalizeStatus(m.status),
    createdAt: typeof m.createdAt === "string" ? m.createdAt : undefined,
    updatedAt: typeof m.updatedAt === "string" ? m.updatedAt : undefined,
  };
}

function toDatetimeString(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return new Date().toISOString();
  return d.toISOString();
}

function buildCreateBody(data: Partial<Match>): Record<string, unknown> {
  const matchDate = toDatetimeString(data.scheduledAt ?? new Date().toISOString());
  const body: Record<string, unknown> = {
    matchDate,
    matchOpponent: String(data.opponentName ?? ""),
    matchCompetition: data.type ?? "LEAGUE",
    matchScore: data.matchScore ?? 0,
    matchLocation: data.matchLocation ?? "HOME",
    status: data.status ?? "SCHEDULED",
  };
  const mt = data.matchTime?.trim();
  if (mt) body.matchTime = mt;
  const ms = data.matchSaison?.trim();
  if (ms) body.matchSaison = ms;
  const team = data.teamId?.trim();
  if (team) body.team = team;
  return body;
}

function buildUpdateBody(data: Partial<Match>): Record<string, unknown> {
  const o: Record<string, unknown> = {};
  if (data.opponentName !== undefined) o.matchOpponent = data.opponentName;
  if (data.scheduledAt !== undefined) o.matchDate = toDatetimeString(data.scheduledAt);
  if (data.matchTime !== undefined) {
    const t = data.matchTime.trim();
    o.matchTime = t || undefined;
  }
  if (data.type !== undefined) o.matchCompetition = data.type;
  if (data.matchLocation !== undefined) o.matchLocation = data.matchLocation;
  if (data.matchSaison !== undefined) {
    const s = data.matchSaison.trim();
    o.matchSaison = s || undefined;
  }
  if (data.matchScore !== undefined) o.matchScore = data.matchScore;
  if (data.status !== undefined) o.status = data.status;
  if (data.teamId !== undefined) {
    const id = data.teamId.trim();
    if (id) o.team = id;
  }
  return o;
}

/**
 * Loads the public matches list with `fetch` and `cache: 'no-store'` so Next.js (and the browser)
 * does not serve a stale static snapshot — data always comes from the API at request time.
 */
export async function fetchMatchesPublic(): Promise<Match[]> {
  const res = await fetch(`${getPublicApiBaseUrl()}/matches`, {
    cache: "no-store",
    credentials: "omit",
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(
      text ? `Matches API ${res.status}: ${text.slice(0, 200)}` : `Matches API failed (${res.status})`,
    );
  }
  const json: unknown = await res.json();
  const raw = unwrapApiData<unknown>({ data: json });
  return coerceArray<unknown>(raw).map(normalizeMatch);
}

/**
 * Single match for public pages — same unauthenticated `fetch` + `no-store` behavior as {@link fetchMatchesPublic}.
 */
export async function fetchMatchPublic(id: string): Promise<Match> {
  const res = await fetch(`${getPublicApiBaseUrl()}/matches/${encodeURIComponent(id)}`, {
    cache: "no-store",
    credentials: "omit",
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(
      text ? `Match API ${res.status}: ${text.slice(0, 200)}` : `Match API failed (${res.status})`,
    );
  }
  const json: unknown = await res.json();
  const raw = unwrapApiData<unknown>({ data: json });
  return normalizeMatch(raw);
}

export const matchesService = {
  getMatches: async (): Promise<Match[]> => {
    const response = await api.get("/matches");
    const raw = unwrapApiData<unknown>(response);
    return coerceArray<unknown>(raw).map(normalizeMatch);
  },

  fetchMatches: async (): Promise<Match[]> => {
    const response = await api.get("/matches");
    const raw = unwrapApiData<unknown>(response);
    return coerceArray<unknown>(raw).map(normalizeMatch);
  },

  getMatchById: async (id: string): Promise<Match> => {
    const response = await api.get(`/matches/${id}`);
    const raw = unwrapApiData<unknown>(response);
    return normalizeMatch(raw);
  },

  createMatch: async (data: Partial<Match>): Promise<Match> => {
    const response = await api.post("/matches", buildCreateBody(data));
    const raw = unwrapApiData<unknown>(response);
    return normalizeMatch(raw);
  },

  updateMatch: async (id: string, data: Partial<Match>): Promise<Match> => {
    const response = await api.put(`/matches/${id}`, buildUpdateBody(data));
    const raw = unwrapApiData<unknown>(response);
    return normalizeMatch(raw);
  },

  deleteMatch: async (id: string): Promise<void> => {
    await api.delete(`/matches/${id}`);
  },

  delayMatch: async (id: string, newDate: string): Promise<unknown> => {
    const response = await api.post(`/matches/${id}/delay`, { newDate });
    return response.data?.data ?? response.data;
  },

  finishMatch: async (id: string): Promise<unknown> => {
    const response = await api.post(`/matches/${id}/finish`);
    return response.data?.data ?? response.data;
  },

  recordGoal: async (id: string): Promise<unknown> => {
    const response = await api.post(`/matches/${id}/record-goal`);
    return response.data?.data ?? response.data;
  },
};
