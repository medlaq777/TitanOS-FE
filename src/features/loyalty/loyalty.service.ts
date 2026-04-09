import api, { unwrapApiData } from "@/services/api";
import { coerceArray } from "@/lib/coerce-api";
import { LoyaltyRecord, LoyaltyStatus } from "./loyalty.types";

const LOYALTY_BASE_PATH = "/loyalty";

function pickNonEmptyString(...vals: unknown[]): string | undefined {
  for (const v of vals) {
    if (typeof v === "string" && v.trim()) return v.trim();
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

function asNumber(v: unknown): number {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim()) {
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return 0;
}

function normalizeStatus(raw: unknown): LoyaltyStatus | undefined {
  const s = pickNonEmptyString(raw)?.toUpperCase();
  if (s === "ACTIVE" || s === "EXPIRED" || s === "CANCELLED" || s === "PENDING") return s;
  return undefined;
}

export function normalizeLoyaltyRecord(raw: unknown): LoyaltyRecord {
  const m = raw as Record<string, unknown>;
  const plan =
  m.plan && typeof m.plan === "object" && m.plan !== null ?
  m.plan as Record<string, unknown> :
  null;

  const planName = pickNonEmptyString(
    m.planName,
    m.plan_name,
    typeof m.plan === "string" ? m.plan : undefined,
    plan?.name,
    plan?.title,
    plan?.label,
    plan?.planName
  );

  const level =
  pickNonEmptyString(m.level, m.tier, m.tierType, m.tier_type) ?? planName ?? "—";

  const explicitStatus = pickNonEmptyString(
    m.status,
    ...(["membershipStatus", "membership_status"] as const).map((k) => m[k]),
    m.state
  );
  let status: LoyaltyStatus | undefined = explicitStatus ? normalizeStatus(explicitStatus) : undefined;
  if (!status && typeof m.isActive === "boolean") {
    status = m.isActive ? "ACTIVE" : "EXPIRED";
  }

  const startsAt = asIsoString(
    m.startsAt ??
    m.starts_at ??
    m.startDate ??
    m.start_date ??
    m.validFrom ??
    m.valid_from
  );
  const endsAt = asIsoString(
    m.endsAt ??
    m.ends_at ??
    m.endDate ??
    m.end_date ??
    m.validTo ??
    m.valid_to ??
    m.expiresAt ??
    m.expires_at
  );

  let userId =
  pickNonEmptyString(m.userId, m.user_id) ?? (
  typeof m.user === "string" ? m.user.trim() : undefined);
  if (!userId && m.user && typeof m.user === "object") {
    const u = m.user as Record<string, unknown>;
    userId = pickNonEmptyString(u._id, u.id);
  }

  const _id = pickNonEmptyString(m._id, m.id) ?? "";

  const rewards = Array.isArray(m.rewards) ? m.rewards : [];

  return {
    _id,
    userId: userId ?? "",
    level,
    points: asNumber(m.points),
    rewards,
    lastActivity: asIsoString(m.lastActivity ?? m.last_activity),
    createdAt: pickNonEmptyString(m.createdAt, m.created_at),
    updatedAt: pickNonEmptyString(m.updatedAt, m.updated_at),
    planName,
    status,
    startsAt,
    endsAt
  };
}

export type LoyaltyCreateInput = {
  userId: string;
  points?: number;
  level?: string;
};

function buildCreateBody(data: LoyaltyCreateInput): Record<string, unknown> {
  const body: Record<string, unknown> = {
    userId: data.userId,
    points: data.points ?? 0
  };
  if (data.level !== undefined && data.level.trim()) body.level = data.level.trim().toUpperCase();
  return body;
}

function buildUpdateBody(data: Partial<LoyaltyCreateInput>): Record<string, unknown> {
  const o: Record<string, unknown> = {};
  if (data.points !== undefined) o.points = data.points;
  if (data.level !== undefined && data.level.trim()) o.level = data.level.trim().toUpperCase();
  return o;
}

export const loyaltyService = {
  list: async (): Promise<LoyaltyRecord[]> => {
    const response = await api.get(LOYALTY_BASE_PATH);
    const raw = unwrapApiData<unknown>(response);
    return coerceArray<unknown>(raw).map(normalizeLoyaltyRecord);
  },


  listMine: async (): Promise<LoyaltyRecord[]> => {
    const response = await api.get(LOYALTY_BASE_PATH);
    const raw = unwrapApiData<unknown>(response);
    const arr = coerceArray<unknown>(raw);
    if (arr.length > 0) return arr.map(normalizeLoyaltyRecord);
    if (raw && typeof raw === "object" && raw !== null && "_id" in raw) {
      return [normalizeLoyaltyRecord(raw)];
    }
    return [];
  },

  getById: async (id: string): Promise<LoyaltyRecord> => {
    const response = await api.get(`${LOYALTY_BASE_PATH}/${id}`);
    const raw = unwrapApiData<unknown>(response);
    return normalizeLoyaltyRecord(raw);
  },

  create: async (data: LoyaltyCreateInput): Promise<LoyaltyRecord> => {
    const response = await api.post(LOYALTY_BASE_PATH, buildCreateBody(data));
    const raw = unwrapApiData<unknown>(response);
    return normalizeLoyaltyRecord(raw);
  },

  update: async (id: string, data: Partial<Pick<LoyaltyCreateInput, "points" | "level">>): Promise<LoyaltyRecord> => {
    const response = await api.put(`${LOYALTY_BASE_PATH}/${id}`, buildUpdateBody(data));
    const raw = unwrapApiData<unknown>(response);
    return normalizeLoyaltyRecord(raw);
  },

  remove: async (id: string): Promise<void> => {
    await api.delete(`${LOYALTY_BASE_PATH}/${id}`);
  }
};
