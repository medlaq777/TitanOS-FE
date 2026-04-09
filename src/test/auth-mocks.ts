import type { User } from "@/features/auth/auth.types";

/** Mirrors `AuthState` in `AuthContext` for tests only. */
export type MockAuthState = {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isLoading: boolean;
  error: string | null;
};

export type MockAuthContextValue = {
  auth: MockAuthState;
  isAuthenticated: boolean;
  login: jest.Mock;
  register: jest.Mock;
  logout: jest.Mock;
};

export function createMockAuthState(overrides: Partial<MockAuthState> = {}): MockAuthState {
  return {
    user: null,
    accessToken: null,
    refreshToken: null,
    isLoading: false,
    error: null,
    ...overrides,
  };
}

const defaultUser: User = {
  id: "507f1f77bcf86cd799439011",
  email: "member@example.com",
  role: "USER",
};

/**
 * Builds the object returned by `useAuth()` for unit tests.
 * Set `authenticated: true` to simulate a signed-in session.
 */
export function createMockAuthContextValue(options: {
  authenticated?: boolean;
  loading?: boolean;
  user?: User | null;
} = {}): MockAuthContextValue {
  const authenticated = options.authenticated ?? false;
  const user =
    options.user !== undefined
      ? options.user
      : authenticated
        ? defaultUser
        : null;
  const accessToken = authenticated ? "test-access-token" : null;
  const refreshToken = authenticated ? "test-refresh-token" : null;

  return {
    auth: createMockAuthState({
      isLoading: options.loading ?? false,
      user,
      accessToken,
      refreshToken,
    }),
    isAuthenticated: authenticated && !!accessToken && !!user,
    login: jest.fn(async () => ({ success: true as const })),
    register: jest.fn(async () => ({ success: true as const })),
    logout: jest.fn(async () => ({ success: true as const })),
  };
}
