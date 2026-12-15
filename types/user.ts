import type { UserRole } from "../lib/constants/roles";

export interface User {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
}

export interface AuthenticatedUser {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  name: string;
}
