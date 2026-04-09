import axios from "axios";
import {
  attachGetRequestDedupe,
  clearClientAuthState,
  decodeJwtExpMs,
  EXPIRY_REDIRECT_THRESHOLD_MS,
  createResponseErrorHandler,
  redirectToLoginFromCurrentPath,
} from "@/utils/api-helpers";

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ?? "";

const api = axios.create({
  baseURL: API_BASE || undefined,
  withCredentials: true,
});

attachGetRequestDedupe(api);

/**
 * Request: ensure API URL is configured; inject Bearer token and block requests when the
 * access token is missing or effectively expired (redirect to login).
 */
api.interceptors.request.use((config) => {
  if (!API_BASE) {
    return Promise.reject(
      new Error(
        "NEXT_PUBLIC_API_URL is not set — axios cannot reach your TitanOS API. Add it to .env.local (same value the app should use in the browser).",
      ),
    );
  }

  if (typeof window !== "undefined") {
    const token = localStorage.getItem("accessToken");
    if (token) {
      const expMs = decodeJwtExpMs(token);
      if (expMs && expMs - Date.now() <= EXPIRY_REDIRECT_THRESHOLD_MS) {
        clearClientAuthState();
        redirectToLoginFromCurrentPath();
        return Promise.reject(new Error("Access token expired or about to expire"));
      }
      config.headers.Authorization = `Bearer ${token}`;
    }
  }

  return config;
});

/**
 * Response: pass successes through; on 429 retry with backoff / Retry-After; on 401 clear
 * auth and redirect to login.
 */
api.interceptors.response.use((response) => response, createResponseErrorHandler(api));

export interface ApiEnvelope<T> {
  data: T;
  message?: string;
}

export function unwrapApiData<T>(response: { data: ApiEnvelope<T> | T }): T {
  const payload = response.data as ApiEnvelope<T>;
  if (payload && typeof payload === "object" && "data" in payload) {
    return payload.data;
  }
  return response.data as T;
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  const err = error as { response?: { data?: { message?: string } } };
  return err.response?.data?.message ?? fallback;
}

export default api;
