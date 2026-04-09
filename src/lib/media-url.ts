
function apiBase(): string {
  return (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/$/, "");
}

function objectKeyFromMinioPathname(pathname: string): string {
  const p = pathname.replace(/^\/+/, "");
  const i = p.indexOf("/");
  if (i === -1) return "";
  return p.slice(i + 1);
}

const STORAGE_FOLDER_PREFIX = /^(profiles|galleries|media|products|teams)\//i;

function storageKeyFromPathname(pathname: string): string | undefined {
  const p = pathname.replace(/^\/+/, "");
  if (!p) return undefined;
  if (STORAGE_FOLDER_PREFIX.test(p)) {
    return p;
  }
  const stripped = objectKeyFromMinioPathname(pathname);
  if (stripped && STORAGE_FOLDER_PREFIX.test(stripped)) {
    return stripped;
  }
  return undefined;
}

function storagePublicFileUrl(base: string, key: string): string {
  const b = base.replace(/\/$/, "");
  const path = b.endsWith("/api") ? "/storage/public/file" : "/api/storage/public/file";
  return `${b}${path}?key=${encodeURIComponent(key)}`;
}

function publicFileUrl(key: string): string {
  const base = apiBase();
  if (!base) return "";
  return storagePublicFileUrl(base, key);
}

export function publicMediaSrc(url: string | null | undefined): string | undefined {
  if (!url?.trim()) return undefined;
  const s = url.trim();

  const base = apiBase();

  if (s.startsWith("/_minio/")) {
    const pathname = s.slice("/_minio".length);
    const path = pathname.startsWith("/") ? pathname : `/${pathname}`;
    const key = storageKeyFromPathname(path);
    if (key) return publicFileUrl(key);
    return s;
  }

  if (!s.startsWith("http://") && !s.startsWith("https://")) {
    const key = s.replace(/^\/+/, "");
    if (STORAGE_FOLDER_PREFIX.test(key)) {
      return publicFileUrl(key);
    }
    if (s.startsWith("/")) {
      return s;
    }
    return undefined;
  }

  if (base) {
    try {
      const u = new URL(s);
      const key = storageKeyFromPathname(u.pathname);
      if (key) return publicFileUrl(key);
    } catch {
      return s;
    }
    return s;
  }

  try {
    const u = new URL(s);
    const originsStr =
      process.env.NEXT_PUBLIC_MINIO_ORIGINS ||
      [
        process.env.NEXT_PUBLIC_MINIO_ORIGIN,
        "http://localhost:9000",
        "http://127.0.0.1:9000",
      ]
        .filter(Boolean)
        .join(",");
    const origins = originsStr.split(",").map((x) => x.trim()).filter(Boolean);
    const requestOrigin = `${u.protocol}//${u.host}`;
    if (!origins.includes(requestOrigin)) {
      return s;
    }
    const path = u.pathname.startsWith("/") ? u.pathname : `/${u.pathname}`;
    return `/_minio${path}${u.search}`;
  } catch {
    return s;
  }
}
