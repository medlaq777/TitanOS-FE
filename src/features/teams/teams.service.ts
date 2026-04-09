import { getPublicApiBaseUrl } from "@/lib/api-config";
import api, { unwrapApiData } from "@/services/api";
import { coerceArray } from "@/lib/coerce-api";
import type { Team, TeamStatus } from "./teams.types";

function asNum(v: unknown): number | undefined {
  if (v == null || v === "") return undefined;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : undefined;
}

export function normalizeTeam(raw: unknown): Team {
  const t = raw as Record<string, unknown>;
  const colors = Array.isArray(t.colors) ? (t.colors as unknown[]).map(String) : undefined;
  const statusRaw = String(t.status ?? "active").toLowerCase();
  const status: TeamStatus = statusRaw === "inactive" ? "inactive" : "active";
  return {
    _id: String(t._id ?? ""),
    name: String(t.name ?? ""),
    shortName: typeof t.shortName === "string" ? t.shortName : undefined,
    slogan: typeof t.slogan === "string" ? t.slogan : undefined,
    description: typeof t.description === "string" ? t.description : undefined,
    logoUrl: typeof t.logoUrl === "string" ? t.logoUrl : undefined,
    colors,
    country: typeof t.country === "string" ? t.country : undefined,
    city: typeof t.city === "string" ? t.city : undefined,
    stadium: typeof t.stadium === "string" ? t.stadium : undefined,
    stadiumCapacity: asNum(t.stadiumCapacity),
    founded: asNum(t.founded),
    trophyCount: asNum(t.trophyCount),
    status,
    createdAt: typeof t.createdAt === "string" ? t.createdAt : undefined,
    updatedAt: typeof t.updatedAt === "string" ? t.updatedAt : undefined
  };
}

/**
 * Single team for public pages — unauthenticated `fetch`, same pattern as public matches.
 */
export async function fetchTeamPublic(id: string): Promise<Team> {
  const res = await fetch(`${getPublicApiBaseUrl()}/teams/${encodeURIComponent(id)}`, {
    cache: "no-store",
    credentials: "omit",
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(
      text ? `Team API ${res.status}: ${text.slice(0, 200)}` : `Team API failed (${res.status})`,
    );
  }
  const json: unknown = await res.json();
  const raw = unwrapApiData<unknown>({ data: json });
  return normalizeTeam(raw);
}

export const teamsService = {
  async list(): Promise<Team[]> {
    const response = await api.get("/teams");
    const raw = unwrapApiData<unknown>(response);
    return coerceArray<unknown>(raw).map(normalizeTeam);
  },

  async getById(id: string): Promise<Team> {
    const response = await api.get(`/teams/${id}`);
    return normalizeTeam(unwrapApiData<unknown>(response));
  },

  async create(body: Record<string, unknown>): Promise<Team> {
    const response = await api.post("/teams", body);
    return normalizeTeam(unwrapApiData<unknown>(response));
  },

  async update(id: string, data: Record<string, unknown>): Promise<Team> {
    const response = await api.put(`/teams/${id}`, data);
    return normalizeTeam(unwrapApiData<unknown>(response));
  },

  async remove(id: string): Promise<void> {
    await api.delete(`/teams/${id}`);
  }
};
