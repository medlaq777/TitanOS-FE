import api, { unwrapApiData } from "@/services/api";
import { coerceArray } from "@/lib/coerce-api";
import { EventStatus, TitanEvent } from "./events.types";

function pickNonEmptyString(...vals: unknown[]): string | undefined {
  for (const v of vals) {
    if (typeof v === "string" && v.trim()) return v.trim();
  }
  return undefined;
}

function pickFiniteNumber(...vals: unknown[]): number | undefined {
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

function normalizeEventStatus(raw: unknown): EventStatus {
  const s = pickNonEmptyString(raw)?.toUpperCase();
  if (s === "SCHEDULED" || s === "LIVE" || s === "ENDED" || s === "CANCELLED") return s;
  return "SCHEDULED";
}


export function normalizeEvent(raw: unknown): TitanEvent {
  const m = raw as Record<string, unknown>;

  const title = String(m.title ?? m.name ?? "");
  const venue = pickNonEmptyString(m.venue, m.location);
  const startsAt =
  asIsoString(m.startsAt) ??
  asIsoString(m.eventDate) ??
  asIsoString(m.event_date) ??
  new Date().toISOString();

  const endsAt = asIsoString(m.endsAt) ?? asIsoString(m.endDate) ?? asIsoString(m.end_date);

  const capacity = pickFiniteNumber(m.capacity, m.maxCapacity, m.max_capacity);
  const imageUrl = pickNonEmptyString(m.imageUrl, m.image, m.cover, m.coverImage, m.thumbnail);

  return {
    _id: String(m._id ?? ""),
    title,
    description: pickNonEmptyString(m.description),
    venue,
    startsAt,
    endsAt,
    status: normalizeEventStatus(m.status),
    capacity,
    userId: pickNonEmptyString(m.userId, m.user_id),
    createdAt: pickNonEmptyString(m.createdAt, m.created_at),
    updatedAt: pickNonEmptyString(m.updatedAt, m.updated_at),
    imageUrl,
  };
}

export type EventWriteInput = {
  userId: string;
  title: string;
  description?: string;
  venue?: string;
  imageUrl?: string;
  startsAt: string;
  endsAt?: string;
  status: EventStatus;
  capacity?: number;
};

function buildCreateBody(data: EventWriteInput): Record<string, unknown> {
  return {
    userId: data.userId,
    name: data.title,
    description: data.description ?? "",
    eventDate: data.startsAt,
    location: data.venue ?? "",
    maxCapacity: data.capacity ?? 0,
    imageUrl: data.imageUrl ?? ""
  };
}

function buildUpdateBody(data: Partial<EventWriteInput>): Record<string, unknown> {
  const o: Record<string, unknown> = {};
  if (data.title !== undefined) o.name = data.title;
  if (data.description !== undefined) o.description = data.description;
  if (data.startsAt !== undefined) o.eventDate = data.startsAt;
  if (data.venue !== undefined) o.location = data.venue;
  if (data.capacity !== undefined) o.maxCapacity = data.capacity;
  if (data.imageUrl !== undefined) o.imageUrl = data.imageUrl;
  return o;
}

export const eventsService = {
  list: async (): Promise<TitanEvent[]> => {
    const response = await api.get("/events");
    const raw = unwrapApiData<unknown>(response);
    return coerceArray<unknown>(raw).map(normalizeEvent);
  },

  getById: async (id: string): Promise<TitanEvent> => {
    const response = await api.get(`/events/${id}`);
    const raw = unwrapApiData<unknown>(response);
    return normalizeEvent(raw);
  },

  create: async (data: EventWriteInput): Promise<TitanEvent> => {
    const response = await api.post("/events", buildCreateBody(data));
    const raw = unwrapApiData<unknown>(response);
    return normalizeEvent(raw);
  },

  update: async (id: string, data: Partial<EventWriteInput>): Promise<TitanEvent> => {
    const response = await api.put(`/events/${id}`, buildUpdateBody(data));
    const raw = unwrapApiData<unknown>(response);
    return normalizeEvent(raw);
  },

  remove: async (id: string): Promise<void> => {
    await api.delete(`/events/${id}`);
  }
};
