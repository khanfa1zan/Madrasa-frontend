
import type { AuthenticatedUser } from "@/types/user";

interface JwtPayload {
  sub: string;
  userId: number;
  role: AuthenticatedUser["role"];
  fullName?: string;
  exp?: number;
}

function getJwtPayload(token: string): JwtPayload {
  const payload = token.split(".")[1];

  if (!payload) {
    throw new Error("Invalid access token");
  }

  const decoded = JSON.parse(
    atob(payload.replace(/-/g, "+").replace(/_/g, "/")),
  ) as JwtPayload;

  return decoded;
}

export function decodeToken(token: string): AuthenticatedUser {
  const decoded = getJwtPayload(token);

  if (
    !decoded.sub ||
    !decoded.userId ||
    !["TEACHER", "ADMIN", "SUPER_ADMIN"].includes(decoded.role)
  ) {
    throw new Error("Invalid user information in access token");
  }

  return {
    id: decoded.userId,
    email: decoded.sub,
    role: decoded.role,
    fullName: decoded.fullName ?? "",
  };
}

export function isAccessTokenValid(
  token: string,
  bufferSeconds = 30,
): boolean {
  try {
    const decoded = getJwtPayload(token);

    return (
      typeof decoded.exp === "number" &&
      decoded.exp > Math.floor(Date.now() / 1000) + bufferSeconds
    );
  } catch {
    return false;
  }
}
