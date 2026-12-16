"use client";

import type { FormEvent } from "react";
import Link from "next/link";
import { GoogleLogin } from "@react-oauth/google";
import LanguageToggle from "@/components/ui/LanguageToggle";
import LoadingButton from "@/components/ui/LoadingButton";
import { useLanguage } from "@/providers/LanguageProvider";

export interface LoginViewProps {
  email: string;
  password: string;
  showPassword: boolean;
  error?: string | null;
  isLoading: boolean;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onToggleShowPassword: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onGoogleSuccess: (credential: string) => void;
}

export default function LoginView({
  email,
  password,
  showPassword,
  error,
  isLoading,
  onEmailChange,
  onPasswordChange,
  onToggleShowPassword,
  onSubmit,
  onGoogleSuccess,
}: LoginViewProps) {
  const { t } = useLanguage();

  return (
    <main className="min-h-screen flex justify-center bg-background px-4 py-3">
      <div className="w-full max-w-[440px]">
        <header className="flex items-center justify-between rounded-xl bg-primary px-4 py-4 text-white shadow-sm">
          <div>
            <h1 className="text-base font-semibold">{t.common.madrasaName}</h1>
            <p className="mt-1 text-xs text-primary-light">
              {t.common.teacherPortal}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <LanguageToggle variant="dark" />
            <span className="rounded-full bg-white/15 px-3 py-1 text-[10px] font-semibold tracking-wide">
              {t.auth.signInBadge}
            </span>
          </div>
        </header>

        <section className="mt-4 rounded-xl bg-surface p-5 shadow-sm">
          <h2 className="text-base text-center font-semibold">
            {t.auth.signInTitle}
          </h2>

          <p className="mt-1 text-xs text-center text-text-secondary">
            {t.auth.welcomeBack}
          </p>

          {/* Google Login */}
          <div className="mt-5 flex justify-center">
            <div className={isLoading ? "pointer-events-none opacity-50" : ""}>
              <GoogleLogin
                onSuccess={(response) => {
                  if (response.credential && !isLoading) {
                    onGoogleSuccess(response.credential);
                  }
                }}
                onError={() => {
                  console.error("Google Sign-In failed");
                }}
                theme="outline"
                size="large"
                text="continue_with"
                shape="rectangular"
                width="100%"
              />
            </div>
          </div>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-border" />
            <span className="text-xs font-medium text-text-muted">
              {t.auth.orSignInEmail}
            </span>
            <div className="h-px flex-1 bg-border" />
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="email"
                className="mb-1 block text-xs font-medium text-text-secondary"
              >
                {t.auth.emailAddress}
              </label>

              <input
                id="email"
                type="email"
                value={email}
                onChange={(event) => onEmailChange(event.target.value)}
                placeholder={t.auth.emailPlaceholder}
                autoComplete="email"
                required
                disabled={isLoading}
                className="w-full rounded-lg border border-border bg-surface-muted px-3 py-3 text-sm outline-none transition focus:border-primary focus:bg-white disabled:opacity-60"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1 block text-xs font-medium text-text-secondary"
              >
                {t.auth.password}
              </label>

              <div className="flex items-center rounded-lg border border-border bg-surface-muted focus-within:border-primary">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => onPasswordChange(event.target.value)}
                  placeholder={t.auth.passwordPlaceholder}
                  autoComplete="current-password"
                  required
                  disabled={isLoading}
                  className="w-full bg-transparent px-3 py-3 text-sm outline-none disabled:opacity-60"
                />

                <button
                  type="button"
                  onClick={onToggleShowPassword}
                  className="px-3 text-xs font-medium text-text-muted"
                >
                  {showPassword ? t.auth.hide : t.auth.show}
                </button>
              </div>
              <div className="mt-2 flex justify-end">
                <Link
                  href="/forgot-password"
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  {t.auth.forgotPassword}
                </Link>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600"
              >
                {error}
              </p>
            )}

            <LoadingButton
              type="submit"
              isLoading={isLoading}
              loadingText={t.auth.signingIn}
              className="w-full rounded-lg bg-primary py-3 text-sm font-semibold text-white transition hover:bg-primary-dark active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {t.auth.signInButton}{" "}
              <span className="inline-block rtl:rotate-180">→</span>
            </LoadingButton>
          </form>

          <p className="mt-6 text-center text-sm text-text-secondary">
            {t.auth.noAccount}{" "}
            <Link
              href="/register"
              className="font-semibold text-primary hover:underline"
            >
              {t.auth.signUp}
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
