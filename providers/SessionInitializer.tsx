"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  isSessionInactiveExpired,
  recordUserActivity,
} from "@/lib/auth/inactivity";
import { APP_ROUTES } from "@/lib/constants/routes";
import {
  logoutUser,
  restoreSession,
} from "@/lib/store/features/auth/authThunks";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";

export default function SessionInitializer() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const pathname = usePathname();
  const { isInitialized, isAuthenticated } = useAppSelector(
    (state) => state.auth,
  );

  const started = useRef(false);
  const expiringRef = useRef(false);

  useEffect(() => {
    if (!started.current && !isInitialized) {
      started.current = true;
      dispatch(restoreSession());
    }
  }, [dispatch, isInitialized]);

  // Enforce 7-day inactivity timeout and reset activity timestamp on user use.
  useEffect(() => {
    if (!isInitialized || !isAuthenticated) {
      expiringRef.current = false;
      return;
    }

    const handleActivityOrResume = async () => {
      if (expiringRef.current) return;

      if (isSessionInactiveExpired()) {
        expiringRef.current = true;
        await dispatch(logoutUser());
        if (pathname !== APP_ROUTES.LOGIN) {
          router.replace(APP_ROUTES.LOGIN);
        }
        return;
      }

      recordUserActivity();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void handleActivityOrResume();
      }
    };

    const handlePointerOrKey = () => {
      void handleActivityOrResume();
    };

    window.addEventListener("pointerdown", handlePointerOrKey, {
      passive: true,
    });
    window.addEventListener("keydown", handlePointerOrKey);
    window.addEventListener("focus", handlePointerOrKey);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("pointerdown", handlePointerOrKey);
      window.removeEventListener("keydown", handlePointerOrKey);
      window.removeEventListener("focus", handlePointerOrKey);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [isInitialized, isAuthenticated, dispatch, router, pathname]);

  return null;
}
