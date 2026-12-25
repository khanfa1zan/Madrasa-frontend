"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/lib/store/hooks";
import { APP_ROUTES } from "@/lib/constants/routes";

export default function Home() {
  const router = useRouter();

  const { user, isAuthenticated, isInitialized } = useAppSelector(
    (state) => state.auth,
  );

  useEffect(() => {
    if (!isInitialized) return;

    if (!isAuthenticated || !user) {
      router.replace(APP_ROUTES.LOGIN);
      return;
    }

    switch (user.role) {
      case "TEACHER":
        router.replace(APP_ROUTES.TEACHER.HOME);
        break;

      case "ADMIN":
        router.replace(APP_ROUTES.ADMIN.HOME);
        break;

      case "SUPER_ADMIN":
        router.replace(APP_ROUTES.SUPER_ADMIN.HOME);
        break;

      default:
        router.replace(APP_ROUTES.LOGIN);
    }
  }, [isInitialized, isAuthenticated, user, router]);

  return null;
}