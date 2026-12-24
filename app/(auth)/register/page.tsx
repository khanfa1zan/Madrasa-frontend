"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { GoogleLogin } from "@react-oauth/google";
import { Eye, EyeOff } from "lucide-react";
import LoadingButton from "@/components/ui/LoadingButton";
import { apiRequest } from "@/lib/api/api-client";
import { useToast } from "@/providers/ToastProvider";

type RegisterResponse = {
  message: string;
};

const REGISTRATION_SUCCESS_MESSAGE =
  "Aapki registration request successfully submit ho gayi hai. Admin approval ka intezaar karein.";

export default function RegisterPage() {
  const { showToast } = useToast();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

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
      await apiRequest<RegisterResponse>("/api/auth/register/google", {
        method: "POST",
        body: JSON.stringify({ idToken: credential }),
      });

      setSuccess(REGISTRATION_SUCCESS_MESSAGE);
      showToast({
        variant: "success",
        title: "Registration Submitted",
        description: REGISTRATION_SUCCESS_MESSAGE,
      });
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
      await apiRequest<RegisterResponse>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          password,
        }),
      });

      setSuccess(REGISTRATION_SUCCESS_MESSAGE);
      showToast({
        variant: "success",
        title: "Registration Submitted",
        description: REGISTRATION_SUCCESS_MESSAGE,
      });
      setFullName("");
      setEmail("");
      setPassword("");
      setShowPassword(false);
    } catch (err: unknown) {
      setError(getErrorMessage(err, "Registration failed. Please try again."));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F6FAF8] px-4 py-10">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-7 text-center">
          <h1 className="text-2xl font-bold text-[#0F5A3E]">Create Account</h1>
          <p className="mt-2 text-sm text-gray-500">
            Register for the Madrasa Management System
          </p>
        </div>

        {success ? (
          <div className="rounded-xl border border-green-200 bg-green-50 p-5 text-center">
            <h2 className="font-semibold text-green-800">
              Registration Submitted
            </h2>
            <p className="mt-2 text-sm text-green-700">{success}</p>
            <Link
              href="/login"
              className="mt-5 inline-block font-semibold text-[#0F5A3E] hover:underline"
            >
              Go to Login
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
              Register instantly using your Google account.
            </p>

            {/* Divider */}
            <div className="my-6 flex items-center gap-3">
              <div className="h-px flex-1 bg-gray-200" />
              <span className="text-xs font-medium text-gray-400">
                OR REGISTER WITH EMAIL
              </span>
              <div className="h-px flex-1 bg-gray-200" />
            </div>

            {/* Manual Registration */}
            <form onSubmit={handleManualRegistration} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Full Name
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  maxLength={120}
                  required
                  disabled={isLoading}
                  className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#0F5A3E]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  maxLength={150}
                  required
                  disabled={isLoading}
                  className="w-full rounded-lg border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#0F5A3E]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Create a password"
                    minLength={8}
                    maxLength={72}
                    required
                    disabled={isLoading}
                    className="w-full rounded-lg border border-gray-200 py-3 pe-11 ps-4 text-sm outline-none transition focus:border-[#0F5A3E]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    title={showPassword ? "Hide password" : "Show password"}
                    disabled={isLoading}
                    className="end-2.5 absolute top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-gray-500 transition hover:bg-gray-100 hover:text-[#0F5A3E] disabled:opacity-50"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                <p className="mt-1 text-xs text-gray-400">
                  Minimum 8 characters.
                </p>
              </div>

              <LoadingButton
                type="submit"
                isLoading={isLoading}
                loadingText="Submitting..."
                className="w-full rounded-lg bg-[#0F5A3E] py-3 font-semibold text-white transition hover:bg-[#0A452E] disabled:cursor-not-allowed disabled:opacity-60"
              >
                Create Account
              </LoadingButton>
            </form>

            <p className="mt-6 text-center text-sm text-gray-500">
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-semibold text-[#0F5A3E] hover:underline"
              >
                Login
              </Link>
            </p>
          </>
        )}
      </div>
    </main>
  );
}
