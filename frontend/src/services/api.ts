/**
 * API Service Layer
 * Handles token refresh and session expiry
 */

// Không đặt VITE_API_BASE: dev gọi thẳng backend local, production dùng cùng origin (nginx proxy /api)
export const API_BASE: string =
  import.meta.env.VITE_API_BASE ||
  (import.meta.env.DEV ? "http://localhost:8080/api" : "/api");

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

const SESSION_EXPIRED_MESSAGE = "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.";

// Endpoint công khai (không dùng access token) → không refresh token
const PUBLIC_ENDPOINTS = [
  "/auth/login",
  "/auth/login/2fa",
  "/auth/reset-password",
  "/auth/forgot-password",
  "/auth/refresh",
];

// Endpoint kiểm tra mật khẩu/mã: lỗi UNAUTHORIZED ở đây là "sai thông tin", KHÔNG phải hết phiên
const CREDENTIAL_ENDPOINTS = [...PUBLIC_ENDPOINTS, "/auth/change-password"];

// ─── Session expiry callback ────────────────────────────────────────────────

let onSessionExpired: (() => void) | null = null;

export function setSessionExpiredCallback(callback: () => void) {
  onSessionExpired = callback;
}

// ─── Token management ───────────────────────────────────────────────────────

// Mặc định token nằm trong sessionStorage (đóng tab là đăng xuất).
// "Ghi nhớ đăng nhập" → localStorage để giữ phiên qua lần mở trình duyệt sau.
function readStorage(storage: Storage, key: string): string | null {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

/** Phiên hiện tại có đang được "ghi nhớ" (lưu trong localStorage) không */
function isPersistentSession(): boolean {
  return !!readStorage(localStorage, "refreshToken");
}

export function getAccessToken(): string | null {
  return readStorage(sessionStorage, "accessToken") || readStorage(localStorage, "accessToken");
}

function getRefreshToken(): string | null {
  return readStorage(sessionStorage, "refreshToken") || readStorage(localStorage, "refreshToken");
}

/** persist mặc định giữ nguyên kiểu lưu của phiên hiện tại (dùng khi refresh token) */
export function setTokens(accessToken: string, refreshToken: string, persist = isPersistentSession()) {
  clearTokens();
  const storage = persist ? localStorage : sessionStorage;
  try {
    storage.setItem("accessToken", accessToken);
    storage.setItem("refreshToken", refreshToken);
  } catch {
    // localStorage bị chặn (chế độ riêng tư...) → vẫn giữ được phiên trong tab hiện tại
    sessionStorage.setItem("accessToken", accessToken);
    sessionStorage.setItem("refreshToken", refreshToken);
  }
}

export function clearTokens() {
  for (const storage of [sessionStorage, localStorage]) {
    try {
      storage.removeItem("accessToken");
      storage.removeItem("refreshToken");
    } catch {
      // bỏ qua
    }
  }
}

function expireSession(): never {
  clearTokens();
  onSessionExpired?.();
  throw new ApiError(401, "SESSION_EXPIRED", SESSION_EXPIRED_MESSAGE);
}

// ─── Response parsing ───────────────────────────────────────────────────────

interface ApiEnvelope {
  success: boolean;
  data?: any;
  error?: ApiErrorData;
}

/**
 * Đọc JSON an toàn: nginx trả HTML 502/504 khi backend đang khởi động lại,
 * 204 không có body → không để SyntaxError lọt ra ngoài.
 */
async function parseResponse(response: Response): Promise<ApiEnvelope> {
  const text = await response.text();
  if (!text) {
    return response.ok
      ? { success: true }
      : { success: false, error: { code: `HTTP_${response.status}`, message: `Lỗi máy chủ (HTTP ${response.status})` } };
  }
  try {
    return JSON.parse(text);
  } catch {
    return {
      success: false,
      error: {
        code: response.status >= 500 ? "SERVER_UNAVAILABLE" : `HTTP_${response.status}`,
        message:
          response.status >= 500
            ? "Máy chủ tạm thời không phản hồi. Vui lòng thử lại sau ít phút."
            : `Phản hồi không hợp lệ từ máy chủ (HTTP ${response.status})`,
      },
    };
  }
}

// ─── Silent token refresh ───────────────────────────────────────────────────

class RefreshRejectedError extends Error {}

// Dùng chung 1 lần refresh cho mọi request đang chờ (refresh token bị rotate sau mỗi lần dùng)
let refreshPromise: Promise<string> | null = null;

function refreshAccessToken(): Promise<string> {
  if (!refreshPromise) {
    refreshPromise = doRefresh().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

async function doRefresh(): Promise<string> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    throw new RefreshRejectedError("No refresh token");
  }

  const response = await fetch(`${API_BASE}/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
    credentials: "include",
  });

  const json = await parseResponse(response);

  if (!json.success) {
    // Máy chủ lỗi tạm thời → không coi là hết phiên
    if (response.status >= 500 || json.error?.code === "SERVER_UNAVAILABLE") {
      throw new ApiError(response.status, json.error?.code || "SERVER_ERROR", json.error?.message || "Server error");
    }
    throw new RefreshRejectedError("Refresh failed");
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

  const token = getAccessToken();
  const isPublicEndpoint = PUBLIC_ENDPOINTS.includes(endpoint);
  const isCredentialEndpoint = CREDENTIAL_ENDPOINTS.includes(endpoint);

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
  let json = await parseResponse(response);

  // If token expired, try to refresh
  if (
    !json.success &&
    json.error?.code === "TOKEN_EXPIRED" &&
    !isPublicEndpoint &&
    getRefreshToken()
  ) {
    let newToken: string;
    try {
      newToken = await refreshAccessToken();
    } catch (refreshError) {
      if (refreshError instanceof RefreshRejectedError) expireSession();
      throw refreshError;
    }

    // Retry original request with new token
    config.headers = {
      ...(config.headers as Record<string, string>),
      Authorization: `Bearer ${newToken}`,
    };

    response = await fetch(`${API_BASE}${endpoint}`, config);
    json = await parseResponse(response);
  }

  // Handle other errors
  if (!json.success) {
    const err: ApiErrorData = json.error || {
      code: "UNKNOWN",
      message: "Request failed",
    };

    // Token không còn hợp lệ → hết phiên (chỉ khi request có gửi token).
    // UNAUTHORIZED ở endpoint đăng nhập/đổi mật khẩu nghĩa là sai mật khẩu → hiển thị đúng lỗi.
    const isTokenFailure = err.code === "TOKEN_EXPIRED" || err.code === "INVALID_TOKEN";
    const isUnauthorized = err.code === "UNAUTHORIZED" && !isCredentialEndpoint;
    if (token && !isPublicEndpoint && (isTokenFailure || isUnauthorized)) {
      expireSession();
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
  fullName?: string | null;
  role: "admin" | "user" | "viewer" | string;
  companyId: string | null;
  companyCode?: string | null;
  companyName?: string | null;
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
