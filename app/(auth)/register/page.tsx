"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { GoogleLogin } from "@react-oauth/google";
import LanguageToggle from "@/components/ui/LanguageToggle";
import { apiRequest } from "@/lib/api/api-client";
import { useLanguage } from "@/providers/LanguageProvider";

type RegisterResponse = {
  message: string;
};

export default function RegisterPage() {
  const { t } = useLanguage();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function getErrorMessage(err: unknown, fallback: string) {
    const apiError = err as {
      data?: { message?: string };
      message?: string;
    };

    return apiError?.data?.message || apiError?.message || fallback;
  }

  async function handleGoogleSuccess(credential: string) {
    if (isLoading) return;

    setIsLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await apiRequest<RegisterResponse>(
        "/api/auth/register/google",
        {
          method: "POST",
          body: JSON.stringify({ idToken: credential }),
        },
      );

      setSuccess(response.message);
    } catch (err: unknown) {
      setError(
        getErrorMessage(err, "Google registration failed. Please try again."),
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleManualRegistration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isLoading) return;

    setIsLoading(true);
    setError("");
    setSuccess("");

    try {
      const response = await apiRequest<RegisterResponse>(
        "/api/auth/register",
        {
          method: "POST",
          body: JSON.stringify({
            fullName: fullName.trim(),
            email: email.trim(),
            password,
          }),
        },
      );

      setSuccess(response.message);
      setFullName("");
      setEmail("");
      setPassword("");
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Registration failed. Please try again."));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F6FAF8] px-4 py-10">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-4 flex justify-end">
          <LanguageToggle variant="light" />
        </div>

        <div className="mb-7 text-center">
          <h1 className="text-2xl font-bold text-[#0F5A3E]">
            {t.auth.createAccount}
          </h1>
          <p className="mt-2 text-sm text-gray-500">
            {t.auth.registerSubtitle}
          </p>
        </div>

        {success ? (
          <div className="rounded-xl border border-green-200 bg-green-50 p-5 text-center">
            <h2 className="font-semibold text-green-800">
              {t.auth.registrationSubmitted}
            </h2>
            <p className="mt-2 text-sm text-green-700">{success}</p>
            <p className="mt-2 text-sm text-gray-600">
              {t.auth.awaitingApproval}
            </p>
            <Link
              href="/login"
              className="mt-5 inline-block font-semibold text-[#0F5A3E] hover:underline"
            >
              {t.auth.goToLogin}
            </Link>
          </div>
        ) : (
          <>
            {error && (
              <div className="mb-5 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                {error}
              </div>
            )}

            {/* Google Registration */}
            <div className="flex justify-center">
              <div
                className={isLoading ? "pointer-events-none opacity-50" : ""}
              >
                <GoogleLogin
                  onSuccess={(response) => {
                    if (response.credential) {
                      handleGoogleSuccess(response.credential);
                    }
                  }}
                  onError={() => {
                    setError("Google Sign-In failed. Please try again.");
                  }}
                  theme="outline"
                  size="large"
                  text="continue_with"
                  shape="rectangular"
                  width="100%"
                />
              </div>
            </div>

            <p className="mt-3 text-center text-xs text-gray-500">
              {t.auth.registerGoogleHint}
            </p>

            {/* Divider */}
            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-gray-200" />
              <span className="text-xs font-medium text-gray-400">
                {t.auth.orRegisterEmail}
              </span>
              <div className="h-px flex-1 bg-gray-200" />
            </div>

            {/* Manual Registration */}
            <form onSubmit={handleManualRegistration} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  {t.auth.fullName}
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={t.auth.fullNamePlaceholder}
                  maxLength={120}
                  required
                  disabled={isLoading}
                  className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#0F5A3E]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  {t.auth.emailAddress}
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.auth.enterEmail}
                  maxLength={150}
                  required
                  disabled={isLoading}
                  className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#0F5A3E]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  {t.auth.password}
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.auth.createPasswordPlaceholder}
                  minLength={8}
                  maxLength={72}
                  required
                  disabled={isLoading}
                  className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#0F5A3E]"
                />
                <p className="mt-1 text-xs text-gray-400">
                  {t.auth.min8Chars}
                </p>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full rounded-lg bg-[#0F5A3E] py-3 font-semibold text-white transition hover:bg-[#0A452E] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading ? t.common.submitting : t.auth.createAccount}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-gray-500">
              {t.auth.alreadyHaveAccount}{" "}
              <Link
                href="/login"
                className="font-semibold text-[#0F5A3E] hover:underline"
              >
                {t.auth.login}
              </Link>
            </p>
          </>
        )}
      </div>
    </main>
  );
}
