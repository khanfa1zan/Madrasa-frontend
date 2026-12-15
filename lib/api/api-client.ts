import { env } from "@/config/env";
<<<<<<< HEAD
=======
import { getAccessToken, setAccessToken } from "../auth/token-store";
>>>>>>> 38ee722ca88103b5b5766d6fa69cb5c6e5bb21e1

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
  name: string;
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

let refreshPromise: Promise<RefreshResponse | null> | null = null;

// All refresh operations share this function.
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
      } catch (error) {
        setAccessToken(null);
        console.error("Session refresh failed:", error);
        return null;
      }
    })().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}

async function requestWithToken(
  path: string,
<<<<<<< HEAD
  options: RequestInit = {},
): Promise<T> {
=======
  options: RequestInit,
): Promise<Response> {
  const method = (options.method ?? "GET").toUpperCase();
>>>>>>> 38ee722ca88103b5b5766d6fa69cb5c6e5bb21e1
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

async function parseResponse<T>(response: Response): Promise<T> {
  if (
    response.status === 204 ||
    response.headers.get("content-length") === "0"
  ) {
    if (!response.ok) {
      throw new ApiError(
        `API request failed with status ${response.status}`,
        response.status,
        null,
      );
    }

    return undefined as T;
  }

  const responseText = await response.text();

  let data: unknown = null;

  if (responseText.trim()) {
    try {
      data = JSON.parse(responseText);
    } catch {
      data = responseText.trim();
    }
  }

  if (!response.ok) {
<<<<<<< HEAD
    throw new ApiError(
      `API request failed with status ${response.status}`,
      response.status,
      data,
    );
=======
    const message =
      typeof data === "string"
        ? data
        : typeof data === "object" &&
            data !== null &&
            "message" in data &&
            typeof data.message === "string"
          ? data.message
          : `API request failed with status ${response.status}`;

    throw new ApiError(message, response.status, data);
>>>>>>> 38ee722ca88103b5b5766d6fa69cb5c6e5bb21e1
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
    const refreshed = await refreshSession();

    if (refreshed?.accessToken) {
      const retryResponse = await requestWithToken(path, options);
      return parseResponse<T>(retryResponse);
    }
  }

  return parseResponse<T>(response);
}
