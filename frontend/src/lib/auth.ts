"use client";

export type UserRole = "ADMIN" | "SALESMAN" | "MARKETING" | "CUSTOMER";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
}

export interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
}

const ACCESS_TOKEN_KEY = "accessToken";
const REFRESH_TOKEN_KEY = "refreshToken";
const USER_KEY = "user";

export function loadAuthState(): AuthState {
  if (typeof window === "undefined") {
    return { user: null, accessToken: null, refreshToken: null };
  }

  const accessToken = window.localStorage.getItem(ACCESS_TOKEN_KEY);
  const refreshToken = window.localStorage.getItem(REFRESH_TOKEN_KEY);
  const rawUser = window.localStorage.getItem(USER_KEY);

  let user: AuthUser | null = null;
  if (rawUser) {
    try {
      user = JSON.parse(rawUser);
    } catch {
      user = null;
    }
  }

  return { user, accessToken, refreshToken };
}

export function saveAuthState(state: AuthState) {
  if (typeof window === "undefined") {
    return;
  }

  if (state.accessToken) {
    window.localStorage.setItem(ACCESS_TOKEN_KEY, state.accessToken);
  } else {
    window.localStorage.removeItem(ACCESS_TOKEN_KEY);
  }

  if (state.refreshToken) {
    window.localStorage.setItem(REFRESH_TOKEN_KEY, state.refreshToken);
  } else {
    window.localStorage.removeItem(REFRESH_TOKEN_KEY);
  }

  if (state.user) {
    window.localStorage.setItem(USER_KEY, JSON.stringify(state.user));
  } else {
    window.localStorage.removeItem(USER_KEY);
  }

  window.dispatchEvent(new Event("auth-state-changed"));
}

export function clearAuthState() {
  saveAuthState({ user: null, accessToken: null, refreshToken: null });
}
