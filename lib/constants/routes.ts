import type { UserRole } from "./roles";

export const APP_ROUTES = {
  LOGIN: "/login",

  TEACHER: {
    HOME: "/teacher",
  },

  SUPER_ADMIN: {
    HOME: "/super-admin",
  },

  ADMIN: {
    HOME: "/admin",
  },
} as const;

export const ROLE_DASHBOARD_ROUTES: Record<UserRole, string> = {
  TEACHER: APP_ROUTES.TEACHER.HOME,
  ADMIN: APP_ROUTES.ADMIN.HOME,
  SUPER_ADMIN: APP_ROUTES.SUPER_ADMIN.HOME,
};

export function getDashboardRouteForRole(role: UserRole): string {
  return ROLE_DASHBOARD_ROUTES[role];
}
