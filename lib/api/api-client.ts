import { env } from "@/config/env";
import { getAccessToken, setAccessToken } from "../auth/token-store";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public data: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface CsrfTokenResponse {
  token: string;
  headerName: string;
}

interface RefreshResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
}

async function fetchCsrfToken(): Promise<CsrfTokenResponse> {
  const response = await fetch(`${env.apiBaseUrl}/api/auth/csrf`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new ApiError("Unable to obtain CSRF token", response.status, null);
  }

  return response.json() as Promise<CsrfTokenResponse>;
}

export function refreshSession(): Promise<RefreshResponse | null> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const csrf = await fetchCsrfToken();

        const response = await fetch(`${env.apiBaseUrl}/api/auth/refresh`, {
          method: "POST",
          credentials: "include",
          headers: {
            Accept: "application/json",
            [csrf.headerName]: csrf.token,
          },
          cache: "no-store",
        });

        if (!response.ok) {
          setAccessToken(null);
          return null;
        }

        const data = (await response.json()) as RefreshResponse;

        if (!data.accessToken) {
          setAccessToken(null);
          return null;
        }

        setAccessToken(data.accessToken);
        return data;
      } catch {
        setAccessToken(null);
        return null;
      }
    })().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}

async function refreshAccessToken(): Promise<RefreshResponse | null> {
  return refreshSession();
}

let refreshPromise: Promise<RefreshResponse | null> | null = null;

async function requestWithToken(
  path: string,
  options: RequestInit,
): Promise<Response> {
  const method = (options.method ?? "GET").toUpperCase();
  const headers = new Headers(options.headers);

  headers.set("Accept", "application/json");

  const accessToken = getAccessToken();

  if (accessToken) {
    headers.set("Authorization", `Bearer ${accessToken}`);
  }

  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;

  if (options.body && !isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    const csrf = await fetchCsrfToken();
    headers.set(csrf.headerName, csrf.token);
  }

  return fetch(`${env.apiBaseUrl}${path}`, {
    ...options,
    method,
    headers,
    credentials: "include",
  });
}

function getApiErrorMessage(data: unknown, status: number): string {
  if (typeof data === "string" && data.trim()) {
    return data.trim();
  }

  if (data && typeof data === "object") {
    const errorData = data as Record<string, unknown>;

    for (const key of ["message", "error", "detail", "title"]) {
      if (typeof errorData[key] === "string" && errorData[key]) {
        return errorData[key];
      }
    }
  }

  return `API request failed with status ${status}`;
}

async function parseResponse<T>(response: Response): Promise<T> {
  if (response.status === 204) {
    if (!response.ok) {
      throw new ApiError(
        `API request failed with status ${response.status}`,
        response.status,
        null,
      );
    }

    return undefined as T;
  }

  const rawText = await response.text();

  let data: unknown = rawText;

  if (rawText.trim()) {
    try {
      data = JSON.parse(rawText);
    } catch {
      // Keep the original plain-text response.
      data = rawText;
    }
  }

  if (!response.ok) {
    let message = `API request failed with status ${response.status}`;

    if (typeof data === "string" && data.trim()) {
      message = data.trim();
    } else if (data && typeof data === "object") {
      const errorData = data as Record<string, unknown>;

      for (const key of ["message", "error", "detail", "title"]) {
        if (typeof errorData[key] === "string" && errorData[key].trim()) {
          message = errorData[key];
          break;
        }
      }
    }

    throw new ApiError(message, response.status, data);
  }

  return data as T;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await requestWithToken(path, options);

  const excludedPaths = [
    "/api/auth/login",
    "/api/auth/refresh",
    "/api/auth/logout",
  ];

  if (response.status === 401 && !excludedPaths.includes(path)) {
    if (!refreshPromise) {
      refreshPromise = refreshAccessToken().finally(() => {
        refreshPromise = null;
      });
    }

    const refreshed = await refreshPromise;

    if (refreshed?.accessToken) {
      const retryResponse = await requestWithToken(path, options);
      return parseResponse<T>(retryResponse);
    }
  }

  return parseResponse<T>(response);
}
