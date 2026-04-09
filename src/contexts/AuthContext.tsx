"use client";

import { ReactNode, useCallback, useLayoutEffect, useMemo, useState } from "react";
import { authService } from "@/features/auth/auth.service";
import { LoginData, RegisterData, User } from "@/features/auth/auth.types";
import { createStrictContext, getErrorMessage, RequestResult } from "@/contexts/context-utils";
import { normalizeEffectiveRole } from "@/features/auth/auth.types";





const SESSION_COOKIE = "titan_session";

function setSessionCookie(value: string) {
  if (typeof document === "undefined") return;
  document.cookie = `${SESSION_COOKIE}=${value}; path=/; SameSite=Lax`;
}

function clearSessionCookie() {
  if (typeof document === "undefined") return;
  document.cookie = `${SESSION_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
}



interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isLoading: boolean;
  error: string | null;
}

interface AuthContextValue {
  auth: AuthState;
  isAuthenticated: boolean;
  login: (data: LoginData) => Promise<RequestResult>;
  register: (data: RegisterData) => Promise<RequestResult>;
  logout: () => Promise<RequestResult>;
}

const [AuthContext, useAuth] = createStrictContext<AuthContextValue>("useAuth", "AuthProvider");

const initialAuthState: AuthState = {
  user: null,
  accessToken: null,
  refreshToken: null,
  isLoading: true,
  error: null
};

function normalizeUser(input: User | null): User | null {
  if (!input) return null;
  const normalizedClubRole = normalizeEffectiveRole(input.clubRole);
  const extra = input as User & {
    _id?: string;
    avatar_url?: string;
    profile_picture?: string;
    profilePicture?: string;
  };
  const normalizedId = input.id?.trim() || extra._id?.trim();
  const avatarFromApi =
    extra.avatar?.trim() ||
    extra.avatarUrl?.trim() ||
    extra.avatar_url?.trim() ||
    extra.profile_picture?.trim() ||
    extra.profilePicture?.trim();
  return {
    ...input,
    id: normalizedId || input.id,
    clubRole: input.role === "ADMIN" ? undefined : normalizedClubRole ?? undefined,
    ...(avatarFromApi ? { avatar: avatarFromApi } : {})
  };
}



export function AuthProvider({ children }: {children: ReactNode;}) {
  const [auth, setAuth] = useState<AuthState>(initialAuthState);

  useLayoutEffect(() => {
    try {
      const accessToken = localStorage.getItem("accessToken");
      const refreshToken = localStorage.getItem("refreshToken");
      const userRaw = localStorage.getItem("titan_user");
      const user: User | null = userRaw ? normalizeUser(JSON.parse(userRaw) as User) : null;
      setAuth({ user, accessToken, refreshToken, isLoading: false, error: null });
    } catch {
      setAuth((prev) => ({ ...prev, isLoading: false }));
    }
  }, []);

  const login = useCallback(async (data: LoginData): Promise<RequestResult> => {
    setAuth((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      const response = await authService.login(data);
      const user = normalizeUser(response.user);
      setAuth({
        user,
        accessToken: response.accessToken,
        refreshToken: response.refreshToken,
        isLoading: false,
        error: null
      });
      if (typeof window !== "undefined") {
        localStorage.setItem("accessToken", response.accessToken);
        localStorage.setItem("refreshToken", response.refreshToken);
        localStorage.setItem("titan_user", JSON.stringify(user));
      }

      setSessionCookie("1");
      return { success: true };
    } catch (error) {
      const message = getErrorMessage(error, "Login failed");
      setAuth((prev) => ({ ...prev, isLoading: false, error: message }));
      return { success: false, error: message };
    }
  }, []);

  const register = useCallback(async (data: RegisterData): Promise<RequestResult> => {
    setAuth((prev) => ({ ...prev, isLoading: true, error: null }));
    try {
      await authService.register(data);
      setAuth((prev) => ({ ...prev, isLoading: false, error: null }));
      return { success: true };
    } catch (error) {
      const message = getErrorMessage(error, "Registration failed");
      setAuth((prev) => ({ ...prev, isLoading: false, error: message }));
      return { success: false, error: message };
    }
  }, []);

  const logout = useCallback(async (): Promise<RequestResult> => {
    try {
      await authService.logout();
    } catch {

    }
    setAuth({ user: null, accessToken: null, refreshToken: null, isLoading: false, error: null });
    if (typeof window !== "undefined") {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      localStorage.removeItem("titan_user");
    }
    clearSessionCookie();
    return { success: true };
  }, []);

  const isAuthenticated = !!auth.accessToken && !!auth.user;

  const value = useMemo<AuthContextValue>(
    () => ({ auth, isAuthenticated, login, register, logout }),
    [auth, isAuthenticated, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export { useAuth };
