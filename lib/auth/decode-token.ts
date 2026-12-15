import type { AuthenticatedUser } from "@/types/user";

interface JwtPayload {
  sub: string;
  userId: number;
  role: AuthenticatedUser["role"];
  fullName?: string;
}

export function decodeToken(token: string): AuthenticatedUser {
  const payload = token.split(".")[1];

  if (!payload) {
    throw new Error("Invalid access token");
  }

  const decoded = JSON.parse(
    atob(payload.replace(/-/g, "+").replace(/_/g, "/"))
  ) as JwtPayload;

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