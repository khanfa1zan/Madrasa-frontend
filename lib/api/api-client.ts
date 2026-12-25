
import { env } from "@/config/env";
import { recordUserActivity } from "../auth/inactivity";
import { getAccessToken, setAccessToken } from "../auth/token-store";
import {
  publishAuthMessage,
  requestAccessTokenFromOtherTab,
} from "../auth/auth-sync";

import { isAccessTokenValid } from "../auth/decode-token";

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

export type RefreshResult =
  | { status: "success"; data: RefreshResponse }
  | { status: "unauthorized" }
  | { status: "temporary-failure"; error: ApiError };

const COLD_START_STATUS_CODES = new Set([
  408, 502, 503, 504, 520, 521, 522, 523, 524,
]);

const COLD_START_RETRY_DELAYS_MS = [2000, 4000, 6000, 8000];
const REQUEST_TIMEOUT_MS = 15000;
const REFRESH_LOCK_NAME = "madrasa-auth-refresh";

type ColdStartListener = (isStarting: boolean) => void;
const coldStartListeners = new Set<ColdStartListener>();
let activeColdStartCount = 0;
let refreshPromise: Promise<RefreshResult> | null = null;

function notifyColdStartListeners() {
  const isStarting = activeColdStartCount > 0;
  coldStartListeners.forEach((listener) => listener(isStarting));
}

export function subscribeColdStartStatus(
  listener: ColdStartListener,
): () => void {
  coldStartListeners.add(listener);
  listener(activeColdStartCount > 0);

  return () => coldStartListeners.delete(listener);
}

function isColdStartStatus(status: number): boolean {
  return COLD_START_STATUS_CODES.has(status);
}

function isColdStartNetworkError(
  error: unknown,
  callerAborted: boolean,
): boolean {
  if (callerAborted) return false;

  if (error instanceof DOMException && error.name === "AbortError") {
    return true;
  }

  return error instanceof TypeError;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithColdStartRetry(
  url: string,
  init: RequestInit,
): Promise<Response> {
  const callerSignal = init.signal;
  let notifiedColdStart = false;

  const markColdStartActive = () => {
    if (!notifiedColdStart) {
      notifiedColdStart = true;
      activeColdStartCount += 1;
      notifyColdStartListeners();
    }
  };

  try {
    for (
      let attempt = 0;
      attempt <= COLD_START_RETRY_DELAYS_MS.length;
      attempt++
    ) {
      if (callerSignal?.aborted) {
        throw new DOMException("Aborted", "AbortError");
      }

      const timeoutController = new AbortController();
      let timedOut = false;

      const onCallerAbort = () => timeoutController.abort();
      callerSignal?.addEventListener("abort", onCallerAbort, {
        once: true,
      });

      const timeoutId = setTimeout(() => {
        timedOut = true;
        timeoutController.abort();
      }, REQUEST_TIMEOUT_MS);

      try {
        const response = await fetch(url, {
          ...init,
          signal: timeoutController.signal,
        });

        clearTimeout(timeoutId);
        callerSignal?.removeEventListener("abort", onCallerAbort);

        if (
          isColdStartStatus(response.status) &&
          attempt < COLD_START_RETRY_DELAYS_MS.length
        ) {
          markColdStartActive();
          await sleep(COLD_START_RETRY_DELAYS_MS[attempt]);
          continue;
        }

        return response;
      } catch (error) {
        clearTimeout(timeoutId);
        callerSignal?.removeEventListener("abort", onCallerAbort);

        const callerAborted = Boolean(
          callerSignal?.aborted && !timedOut,
        );

        if (
          isColdStartNetworkError(error, callerAborted) &&
          attempt < COLD_START_RETRY_DELAYS_MS.length
        ) {
          markColdStartActive();
          await sleep(COLD_START_RETRY_DELAYS_MS[attempt]);
          continue;
        }

        if (isColdStartNetworkError(error, callerAborted)) {
          throw new ApiError(
            "Application is temporarily unavailable. Please try again.",
            503,
            null,
          );
        }

        throw error;
      }
    }

    throw new ApiError(
      "Application is temporarily unavailable. Please try again.",
      503,
      null,
    );
  } finally {
    if (notifiedColdStart) {
      activeColdStartCount = Math.max(0, activeColdStartCount - 1);
      notifyColdStartListeners();
    }
  }
}

async function fetchCsrfToken(): Promise<CsrfTokenResponse> {
  const response = await fetchWithColdStartRetry(
    `${env.apiBaseUrl}/api/auth/csrf`,
    {
      method: "GET",
      credentials: "include",
      headers: { Accept: "application/json" },
      cache: "no-store",
    },
  );

  if (!response.ok) {
    throw new ApiError(
      "Unable to obtain CSRF token",
      response.status,
      null,
    );
  }

  return response.json() as Promise<CsrfTokenResponse>;
}

async function performRefresh(): Promise<RefreshResult> {
  try {
    const csrf = await fetchCsrfToken();

    const response = await fetchWithColdStartRetry(
      `${env.apiBaseUrl}/api/auth/refresh`,
      {
        method: "POST",
        credentials: "include",
        headers: {
          Accept: "application/json",
          [csrf.headerName]: csrf.token,
        },
        cache: "no-store",
      },
    );

    if (response.status === 401 || response.status === 403) {
      setAccessToken(null);
      return { status: "unauthorized" };
    }

    if (!response.ok) {
      return {
        status: "temporary-failure",
        error: new ApiError(
          "Unable to restore session. Please try again.",
          response.status,
          null,
        ),
      };
    }

    const data = (await response.json()) as RefreshResponse;

    if (!data.accessToken) {
      return {
        status: "temporary-failure",
        error: new ApiError("Invalid refresh response", 500, null),
      };
    }

    setAccessToken(data.accessToken);
    recordUserActivity(true);

    publishAuthMessage({
      type: "TOKEN_UPDATED",
      accessToken: data.accessToken,
    });

    return { status: "success", data };
  } catch (error) {
    const apiError =
      error instanceof ApiError
        ? error
        : new ApiError("Session restoration failed temporarily.", 503, null);

    return {
      status: "temporary-failure",
      error: apiError,
    };
  }
}

async function refreshWithCrossTabLock(): Promise<RefreshResult> {
  const refreshSafely = async (): Promise<RefreshResult> => {
    // Check whether another tab already has a valid access token.
    const sharedToken = await requestAccessTokenFromOtherTab();

    if (
      sharedToken &&
      isAccessTokenValid(sharedToken.accessToken)
    ) {
      setAccessToken(sharedToken.accessToken);
      recordUserActivity(true);

      return {
        status: "success",
        data: {
          accessToken: sharedToken.accessToken,
          tokenType: "Bearer",
          expiresIn: 0,
          name: sharedToken.name,
        },
      };
    }

    return performRefresh();
  };

  if (
    typeof navigator === "undefined" ||
    !navigator.locks
  ) {
    return refreshSafely();
  }

  return navigator.locks.request(
    REFRESH_LOCK_NAME,
    { mode: "exclusive" },
    refreshSafely,
  );
}

export function refreshSession(): Promise<RefreshResult> {
  if (!refreshPromise) {
    refreshPromise = refreshWithCrossTabLock().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}

async function requestWithToken(
  path: string,
  options: RequestInit = {},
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

  return fetchWithColdStartRetry(`${env.apiBaseUrl}${path}`, {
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
    "/api/auth/google",
    "/api/auth/register",
    "/api/auth/register/google",
    "/api/auth/refresh",
    "/api/auth/logout",
  ];

  if (response.status === 401 && !excludedPaths.includes(path)) {
    const refreshed = await refreshSession();

    if (refreshed.status === "temporary-failure") {
      throw refreshed.error;
    }

    if (refreshed.status === "unauthorized") {
      throw new ApiError("Session expired. Please log in again.", 401, null);
    }

    const retryResponse = await requestWithToken(path, options);
    const parsed = await parseResponse<T>(retryResponse);
    recordUserActivity();
    return parsed;
  }

  const parsed = await parseResponse<T>(response);

  if (getAccessToken()) {
    recordUserActivity();
  }

  return parsed;
}
