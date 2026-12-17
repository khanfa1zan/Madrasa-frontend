"use client";

export const INACTIVITY_LIMIT_MS = 7 * 24 * 60 * 60 * 1000;
const LAST_ACTIVITY_STORAGE_KEY = "madrasa_last_activity_at";
const ACTIVITY_WRITE_THROTTLE_MS = 30_000;

let lastWriteTimestamp = 0;

function isBrowser(): boolean {
  return (
    typeof window !== "undefined" && typeof window.localStorage !== "undefined"
  );
}

export function getLastActivityAt(): number | null {
  if (!isBrowser()) {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(LAST_ACTIVITY_STORAGE_KEY);
    if (!raw) return null;

    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function recordUserActivity(force = false): void {
  if (!isBrowser()) {
    return;
  }

  const now = Date.now();
  if (!force && now - lastWriteTimestamp < ACTIVITY_WRITE_THROTTLE_MS) {
    return;
  }

  lastWriteTimestamp = now;

  try {
    window.localStorage.setItem(LAST_ACTIVITY_STORAGE_KEY, String(now));
  } catch {
    // Ignore storage quota or privacy-mode errors.
  }
}

export function clearUserActivity(): void {
  lastWriteTimestamp = 0;

  if (!isBrowser()) {
    return;
  }

  try {
    window.localStorage.removeItem(LAST_ACTIVITY_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

export function isSessionInactiveExpired(): boolean {
  const lastActivityAt = getLastActivityAt();
  if (lastActivityAt === null) {
    return false;
  }

  return Date.now() - lastActivityAt > INACTIVITY_LIMIT_MS;
}
