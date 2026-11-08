import type { ApiErrorPayload, LoginResponse, User } from "./types";

export const STORAGE_KEYS = {
  access: "css.access",
  refresh: "css.refresh",
  user: "css.user",
} as const;

const API_BASE = (
  import.meta.env.PUBLIC_API_BASE_URL || "http://127.0.0.1:8000/api"
).replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;
  code: string;
  detail: unknown;

  constructor(message: string, status = 0, code = "REQUEST_FAILED", detail?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.detail = detail;
  }
}

export function apiUrl(path: string): string {
  return `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;
}

export function getAccessToken(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEYS.access);
  } catch {
    return null;
  }
}

export function getRefreshToken(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEYS.refresh);
  } catch {
    return null;
  }
}

export function getStoredUser(): User | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.user);
    if (!raw) return null;
    return JSON.parse(raw) as User;
  } catch {
    return null;
  }
}

export function storeSession(payload: LoginResponse): void {
  localStorage.setItem(STORAGE_KEYS.access, payload.access);
  localStorage.setItem(STORAGE_KEYS.refresh, payload.refresh);
  localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(payload.user));
}

export function storeAccessToken(access: string): void {
  localStorage.setItem(STORAGE_KEYS.access, access);
}

export function clearSession(): void {
  localStorage.removeItem(STORAGE_KEYS.access);
  localStorage.removeItem(STORAGE_KEYS.refresh);
  localStorage.removeItem(STORAGE_KEYS.user);
}

export function redirectToLogin(): void {
  if (typeof window === "undefined") return;
  if (window.location.pathname === "/login") return;
  const next = `${window.location.pathname}${window.location.search}`;
  window.location.replace(`/login?next=${encodeURIComponent(next)}`);
}

function headersWithAuth(init?: HeadersInit): Headers {
  const headers = new Headers(init);
  const token = getAccessToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (!headers.has("Accept")) headers.set("Accept", "application/json");
  return headers;
}

async function parseBody(response: Response): Promise<unknown> {
  if (response.status === 204) return undefined;
  const text = await response.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

function errorFromResponse(response: Response, payload: unknown): ApiError {
  const data = (payload && typeof payload === "object" ? payload : {}) as ApiErrorPayload;
  const code = data.code || (response.status === 401 ? "TOKEN_INVALID" : "REQUEST_FAILED");
  const message =
    data.message ||
    (typeof payload === "string" && payload.trim()) ||
    `请求失败（HTTP ${response.status}）`;
  return new ApiError(message, response.status, code, data.detail);
}

let refreshPromise: Promise<boolean> | null = null;

async function refreshAccessToken(): Promise<boolean> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const refresh = getRefreshToken();
    if (!refresh) return false;

    try {
      const response = await fetch(apiUrl("/auth/refresh"), {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ refresh }),
      });
      if (!response.ok) return false;
      const payload = (await parseBody(response)) as { access?: string; refresh?: string };
      if (!payload?.access) return false;
      storeAccessToken(payload.access);
      if (payload.refresh) {
        localStorage.setItem(STORAGE_KEYS.refresh, payload.refresh);
      }
      return true;
    } catch {
      return false;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  retryOnUnauthorized?: boolean;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, retryOnUnauthorized = true, ...init } = options;
  const headers = headersWithAuth(init.headers);
  let requestBody: BodyInit | undefined;

  if (body !== undefined) {
    if (typeof body === "string" || body instanceof FormData) {
      requestBody = body;
    } else {
      headers.set("Content-Type", "application/json");
      requestBody = JSON.stringify(body);
    }
  }

  let response: Response;
  try {
    response = await fetch(apiUrl(path), {
      ...init,
      headers,
      body: requestBody,
    });
  } catch {
    throw new ApiError(
      "无法连接后端服务，请确认 Django 已在 http://127.0.0.1:8000 运行",
      0,
      "NETWORK_ERROR",
    );
  }

  if (response.status === 401 && retryOnUnauthorized) {
    const hadToken = Boolean(getAccessToken());
    const refreshed = hadToken ? await refreshAccessToken() : false;
    if (refreshed) {
      return apiRequest<T>(path, { ...options, retryOnUnauthorized: false });
    }
    clearSession();
    redirectToLogin();
    throw new ApiError("登录已过期，请重新登录", 401, "TOKEN_INVALID");
  }

  const payload = await parseBody(response);
  if (!response.ok) {
    throw errorFromResponse(response, payload);
  }
  return payload as T;
}

export function apiGet<T>(path: string): Promise<T> {
  return apiRequest<T>(path, { method: "GET" });
}

export function apiPost<T>(path: string, body?: unknown): Promise<T> {
  return apiRequest<T>(path, { method: "POST", body });
}

export function apiPut<T>(path: string, body?: unknown): Promise<T> {
  return apiRequest<T>(path, { method: "PUT", body });
}

export async function loginRequest(username: string, password: string): Promise<LoginResponse> {
  let response: Response;
  try {
    response = await fetch(apiUrl("/auth/login"), {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ username, password }),
    });
  } catch {
    throw new ApiError(
      "无法连接后端服务，请确认 Django 已在 http://127.0.0.1:8000 运行",
      0,
      "NETWORK_ERROR",
    );
  }

  const payload = await parseBody(response);
  if (!response.ok) {
    throw errorFromResponse(response, payload);
  }

  const data = payload as LoginResponse;
  if (!data?.access || !data?.refresh || !data?.user) {
    throw new ApiError("登录响应缺少 token 或用户信息", 500, "INVALID_RESPONSE");
  }
  storeSession(data);
  return data;
}

export function buildQuery(params: Record<string, string | number | boolean | null | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}
