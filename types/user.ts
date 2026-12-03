import type { UserRole } from "../lib/constants/roles";

export interface User {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
}   