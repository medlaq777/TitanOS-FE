import type { Gallery } from "./galleries.types";

function pickId(v: unknown): string | undefined {
  if (v == null) return undefined;
  if (typeof v === "string") return v;
  return String(v);
}

function pickString(v: unknown): string | undefined {
  if (v == null) return undefined;
  const s = typeof v === "string" ? v : String(v);
  return s === "" ? undefined : s;
}


export function normalizeGallery(raw: unknown): Gallery {
  const r = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
  const url = pickString(r.url);
  return {
    _id: pickId(r._id) ?? "",
    title: pickString(r.title) ?? "",
    matchId: pickId(r.matchId),
    url,
    mediaType: pickString(r.mediaType),
    uploadDate: pickString(r.uploadDate),
    coverImageUrl: url,
    createdAt: pickString(r.createdAt),
    updatedAt: pickString(r.updatedAt)
  };
}
