
"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { getAccessToken } from "@/lib/auth/token-store";
import { isAccessTokenValid } from "@/lib/auth/decode-token";
import {
  clearUserActivity,
  isSessionInactiveExpired,
  recordUserActivity,
} from "@/lib/auth/inactivity";
import {
  subscribeToAuthMessages,
  publishAuthMessage,
} from "@/lib/auth/auth-sync";
import { setAccessToken } from "@/lib/auth/token-store";
import { APP_ROUTES } from "@/lib/constants/routes";
import {
  logoutUser,
  restoreSession,
} from "@/lib/store/features/auth/authThunks";
import {
  clearCredentials,
  setCredentials,
} from "@/lib/store/features/auth/authSlice";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import { AuthenticatedUser } from "@/types/user";

export default function SessionInitializer() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const pathname = usePathname();

  const { isInitialized, isAuthenticated, user } = useAppSelector(
    (state) => state.auth,
  );

  const started = useRef(false);
  const expiringRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;

    const restore = async () => {
      const result = await dispatch(restoreSession());

      if (cancelled) return;

      if (
        restoreSession.rejected.match(result) &&
        result.payload === "Session temporarily unavailable"
      ) {
        retryTimer = setTimeout(restore, 5000);
      }
    };

    if (!started.current && !isInitialized) {
      started.current = true;
      void restore();
    }

    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [dispatch, isInitialized]);

  // Cross-tab authentication synchronization
  useEffect(() => {
    return subscribeToAuthMessages((message) => {
      switch (message.type) {
        case "LOGIN": {
          setAccessToken(message.accessToken);
          dispatch(
            setCredentials({
              user: message.user as AuthenticatedUser,
              accessToken: message.accessToken,
            }),
          );
          break;
        }

        case "LOGOUT": {
          setAccessToken(null);
          clearUserActivity();
          dispatch(clearCredentials());

          if (pathname !== APP_ROUTES.LOGIN) {
            router.replace(APP_ROUTES.LOGIN);
          }
          break;
        }

        case "TOKEN_UPDATED": {
          setAccessToken(message.accessToken);

          const currentUser = user;

          if (currentUser !== null) {
            dispatch(
              setCredentials({
                user: currentUser,
                accessToken: message.accessToken,
              }),
            );
          }
          break;
        }

        case "TOKEN_REQUEST": {
          const currentToken = getAccessToken();

          if (currentToken && isAccessTokenValid(currentToken)) {
            publishAuthMessage({
              type: "TOKEN_RESPONSE",
              accessToken: currentToken,
              name: user?.fullName ?? "",
            });
          }

          break;
        }

        case "TOKEN_RESPONSE": {
          break;
        }
      }
    });
  }, [dispatch, pathname, router, user]);

  // Seven-day inactivity enforcement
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

    const handleActivity = () => {
      void handleActivityOrResume();
    };

    window.addEventListener("pointerdown", handleActivity, {
      passive: true,
    });
    window.addEventListener("keydown", handleActivity);
    window.addEventListener("focus", handleActivity);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("pointerdown", handleActivity);
      window.removeEventListener("keydown", handleActivity);
      window.removeEventListener("focus", handleActivity);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [isInitialized, isAuthenticated, dispatch, router, pathname]);

  return null;
}
