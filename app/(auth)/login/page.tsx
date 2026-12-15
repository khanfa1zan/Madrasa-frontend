"use client";

import { useState, type FormEvent } from "react";
import LoginView from "@/components/auth/LoginView";
import { getDashboardRouteForRole } from "@/lib/constants/routes";
import {
  loginUser,
  loginWithGoogle,
} from "@/lib/store/features/auth/authThunks";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";
import { usePageTransition } from "@/providers/PageTransitionProvider";

export default function LoginPage() {
  const dispatch = useAppDispatch();

  const { isTransitioning, navigateWithTransition } = usePageTransition();

  const { status, error } = useAppSelector((state) => state.auth);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const isLoading = status === "loading";
  const isBusy = isLoading || isTransitioning;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isBusy) return;

    try {
      const result = await dispatch(
        loginUser({
          email: email.trim(),
          password,
        }),
      ).unwrap();

      const targetRoute = getDashboardRouteForRole(result.user.role);

      navigateWithTransition(targetRoute, { method: "replace" });
    } catch {
      // Error is managed by authSlice.
    }
  }

  async function handleGoogleSuccess(credential: string) {
    if (isBusy) return;

    try {
      const result = await dispatch(loginWithGoogle(credential)).unwrap();

      const targetRoute = getDashboardRouteForRole(result.user.role);

      navigateWithTransition(targetRoute, { method: "replace" });
    } catch {
      // Error is managed by authSlice.
    }
  }

  return (
    <LoginView
      email={email}
      password={password}
      showPassword={showPassword}
      error={error}
      isLoading={isBusy}
      onEmailChange={setEmail}
      onPasswordChange={setPassword}
      onToggleShowPassword={() => setShowPassword((prev) => !prev)}
      onSubmit={handleSubmit}
      onGoogleSuccess={handleGoogleSuccess}
    />
  );
}
