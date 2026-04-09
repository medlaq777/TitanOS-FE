import type {
  AxiosInstance,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from "axios";

/** Cookie cleared alongside localStorage on logout / 401. */
export const SESSION_COOKIE = "titan_session";

/** If JWT expires within this window, treat as expired and send user to login. */
export const EXPIRY_REDIRECT_THRESHOLD_MS = 60 * 1000;

const MAX_429_RETRIES = 4;

/** In-flight GETs keyed by URL + params so parallel identical GETs share one network call. */
const inFlightGet = new Map<string, Promise<AxiosResponse>>();

function stableGetKey(config: InternalAxiosRequestConfig): string | null {
  const method = (config.method ?? "get").toLowerCase();
  if (method !== "get") return null;
  const base = config.baseURL ?? "";
  const path = config.url ?? "";
  const params =
    config.params && typeof config.params === "object"
      ? JSON.stringify(config.params, Object.keys(config.params as object).sort())
      : "";
  return `${base}|${path}|${params}`;
}

/**
 * Wraps `instance.request` so concurrent GETs with the same key reuse one promise.
 */
export function attachGetRequestDedupe(instance: AxiosInstance): void {
  const originalRequest = instance.request.bind(instance);
  instance.request = function requestWithDedupe<T = unknown, R = AxiosResponse<T>, D = unknown>(
    config: InternalAxiosRequestConfig<D>,
  ): Promise<R> {
    const key = stableGetKey(config);
    if (key) {
      const existing = inFlightGet.get(key);
      if (existing) return existing as Promise<R>;
    }
    const promise = originalRequest<T, R, D>(config).finally(() => {
      if (key) inFlightGet.delete(key);
    }) as Promise<R>;
    if (key) inFlightGet.set(key, promise as Promise<AxiosResponse>);
    return promise;
  };
}

/** Returns JWT `exp` in milliseconds since epoch, or null if missing/invalid. */
export function decodeJwtExpMs(token: string): number | null {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(base64)) as { exp?: number };
    if (!payload.exp || !Number.isFinite(payload.exp)) return null;
    return payload.exp * 1000;
  } catch {
    return null;
  }
}

export function clearClientAuthState(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("titan_user");
  document.cookie = `${SESSION_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
}

function shouldSkipAuthRedirect(currentPath: string): boolean {
  return currentPath.startsWith("/auth/");
}

export function redirectToLoginFromCurrentPath(): void {
  if (typeof window === "undefined") return;
  const path = window.location.pathname;
  if (shouldSkipAuthRedirect(path)) return;

  const target = new URL("/auth/login", window.location.origin);
  target.searchParams.set("from", `${window.location.pathname}${window.location.search}`);
  window.location.replace(target.toString());
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

type ConfigWith429Retry = InternalAxiosRequestConfig & { __retry429?: number };

function backoffMsAfter429(attemptIndex: number, retryAfterHeader: unknown): number {
  const retryAfterSec = retryAfterHeader ? parseInt(String(retryAfterHeader), 10) : NaN;
  if (Number.isFinite(retryAfterSec) && retryAfterSec > 0) {
    return retryAfterSec * 1000;
  }
  return Math.min(400 * 2 ** attemptIndex, 12_000);
}

/**
 * Response interceptor error branch: retry 429 with Retry-After or exponential backoff;
 * on 401, clear session and redirect to login.
 */
export function createResponseErrorHandler(api: AxiosInstance) {
  return async (error: unknown) => {
    const config = (error as { config?: ConfigWith429Retry }).config;
    const status = (error as { response?: { status?: number; headers?: Record<string, unknown> } })
      .response?.status;

    if (status === 429 && config && typeof config.url === "string") {
      const n = config.__retry429 ?? 0;
      if (n < MAX_429_RETRIES) {
        config.__retry429 = n + 1;
        const retryAfter = (error as { response?: { headers?: { "retry-after"?: string } } })
          .response?.headers?.["retry-after"];
        await delay(backoffMsAfter429(n, retryAfter));
        return api.request(config);
      }
    }

    if (typeof window !== "undefined" && status === 401) {
      clearClientAuthState();
      redirectToLoginFromCurrentPath();
    }

    return Promise.reject(error);
  };
}
