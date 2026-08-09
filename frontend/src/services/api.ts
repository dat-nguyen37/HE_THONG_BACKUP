/**
 * API Service Layer
 * Handles token refresh and session expiry
 */

const API_BASE =
  `${import.meta.env.VITE_API_BASE}` || "http://localhost:8080/api";

// ─── Error types ────────────────────────────────────────────────────────────

export interface ApiErrorData {
  code: string;
  message: string;
}

export class ApiError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// ─── Session expiry callback ────────────────────────────────────────────────

let onSessionExpired: (() => void) | null = null;

export function setSessionExpiredCallback(callback: () => void) {
  onSessionExpired = callback;
}

// ─── Token management ───────────────────────────────────────────────────────

function getAccessToken(): string | null {
  return sessionStorage.getItem("accessToken");
}

function getRefreshToken(): string | null {
  return sessionStorage.getItem("refreshToken");
}

function setTokens(accessToken: string, refreshToken: string) {
  sessionStorage.setItem("accessToken", accessToken);
  sessionStorage.setItem("refreshToken", refreshToken);
}

function clearTokens() {
  sessionStorage.removeItem("accessToken");
  sessionStorage.removeItem("refreshToken");
}

// ─── Silent token refresh ───────────────────────────────────────────────────

let isRefreshing = false;
let refreshPromise: Promise<string> | null = null;

async function refreshAccessToken(): Promise<string> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    throw new Error("No refresh token");
  }

  const response = await fetch(`${API_BASE}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
    credentials: "include",
  });

  const json = await response.json();

  if (!json.success) {
    throw new Error("Refresh failed");
  }

  const { accessToken, refreshToken: newRefreshToken } = json.data;
  setTokens(accessToken, newRefreshToken);
  return accessToken;
}

// ─── Generic request helper ─────────────────────────────────────────────────

interface ApiOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
}

export async function request<T>(
  endpoint: string,
  options: ApiOptions = {},
): Promise<T> {
  const { method = "GET", body, headers = {} } = options;

  let token = getAccessToken();

  const config: RequestInit = {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    credentials: "include",
  };

  if (body) {
    config.body = JSON.stringify(body);
  }

  let response = await fetch(`${API_BASE}${endpoint}`, config);
  let json = await response.json();

  // If token expired, try to refresh
  if (
    !json.success &&
    json.error?.code === "TOKEN_EXPIRED" &&
    getRefreshToken()
  ) {
    try {
      if (!isRefreshing) {
        isRefreshing = true;
        refreshPromise = refreshAccessToken();
      }

      const newToken = await refreshPromise!;
      isRefreshing = false;
      refreshPromise = null;

      // Retry original request with new token
      config.headers = {
        ...(config.headers as Record<string, string>),
        Authorization: `Bearer ${newToken}`,
      };

      response = await fetch(`${API_BASE}${endpoint}`, config);
      json = await response.json();
    } catch (refreshError) {
      isRefreshing = false;
      refreshPromise = null;
      clearTokens();

      // Notify session expired
      if (onSessionExpired) {
        onSessionExpired();
      }

      throw new ApiError(
        401,
        "SESSION_EXPIRED",
        "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
      );
    }
  }

  // Handle other errors
  if (!json.success) {
    const err: ApiErrorData = json.error || {
      code: "UNKNOWN",
      message: "Request failed",
    };

    // Session expired / invalid token
    if (
      err.code === "TOKEN_EXPIRED" ||
      err.code === "INVALID_TOKEN" ||
      err.code === "UNAUTHORIZED"
    ) {
      clearTokens();
      if (onSessionExpired) {
        onSessionExpired();
      }
      throw new ApiError(
        401,
        "SESSION_EXPIRED",
        "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
      );
    }

    // 2FA errors - don't trigger session expired
    if (err.code === "2FA_ERROR") {
      throw new ApiError(response.status, err.code, err.message);
    }

    throw new ApiError(response.status, err.code, err.message);
  }

  return json as T;
}

// ─── Auth API types ─────────────────────────────────────────────────────────

export interface LoginRequest {
  username: string;
  password: string;
  rememberMe?: boolean;
}

export interface User {
  id: string;
  username: string;
  email: string;
  role: string;
}

export interface LoginResponse {
  success: true;
  data: {
    user: User;
    tokens?: {
      accessToken: string;
      refreshToken: string;
    };
    requires2fa?: boolean;
    tempToken?: string;
  };
}

export interface RefreshTokenResponse {
  success: true;
  data: {
    accessToken: string;
    refreshToken: string;
  };
}

export interface MessageResponse {
  success: true;
  data: {
    message: string;
  };
}

export interface GetMeResponse {
  success: true;
  data: User;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  password: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

// ─── Auth API ───────────────────────────────────────────────────────────────

export const authApi = {
  /** POST /api/auth/login */
  login: (data: LoginRequest) =>
    request<LoginResponse>("/auth/login", { method: "POST", body: data }),

  /** POST /api/auth/logout (requires auth) */
  logout: () => request<MessageResponse>("/auth/logout", { method: "POST" }),

  /** POST /api/auth/refresh */
  refreshToken: (refreshToken: string) =>
    request<RefreshTokenResponse>("/auth/refresh", {
      method: "POST",
      body: { refreshToken },
    }),

  /** POST /api/auth/forgot-password */
  forgotPassword: (data: ForgotPasswordRequest) =>
    request<MessageResponse>("/auth/forgot-password", {
      method: "POST",
      body: data,
    }),

  /** POST /api/auth/reset-password */
  resetPassword: (data: ResetPasswordRequest) =>
    request<MessageResponse>("/auth/reset-password", {
      method: "POST",
      body: data,
    }),

  /** PUT /api/auth/change-password (requires auth) */
  changePassword: (data: ChangePasswordRequest) =>
    request<MessageResponse>("/auth/change-password", {
      method: "PUT",
      body: data,
    }),

  /** GET /api/auth/me (requires auth) */
  getMe: () => request<GetMeResponse>("/auth/me", { method: "GET" }),
};
