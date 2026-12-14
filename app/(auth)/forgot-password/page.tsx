"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  forgotPassword,
  resetPassword,
} from "@/lib/store/features/auth/authThunks";
import { useAppDispatch } from "@/lib/store/hooks";
import LoadingButton from "@/components/ui/LoadingButton";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function ForgotPasswordPage() {
  const dispatch = useAppDispatch();
  const router = useRouter();

  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  function handleStartOver() {
    setEmail("");
    setOtp("");
    setNewPassword("");
    setConfirmPassword("");
    setError("");
    setMessage("");
    setStep(1);
  }

  async function handleSendOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    setLoading(true);
    setError("");

    try {
      const result = await dispatch(forgotPassword({ email })).unwrap();

      setMessage(result);
      setStep(2);
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      await dispatch(resetPassword({ email, otp, newPassword })).unwrap();

      setMessage("Password reset successfully. Redirecting to login...");

      setOtp("");
      setNewPassword("");
      setConfirmPassword("");
      setEmail("");

      setTimeout(() => {
        router.push("/login");
      }, 2500);
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    handleStartOver();
  }, []);
  return (
    <main className="min-h-screen flex justify-center bg-background px-4 py-3">
      <div className="w-full max-w-[440px]">
        <header className="rounded-xl bg-primary px-4 py-4 text-white shadow-sm">
          <h1 className="text-base font-semibold">Madrasa-e-Taiba</h1>
          <p className="mt-1 text-xs text-primary-light">Teacher Portal</p>
        </header>

        <section className="mt-4 rounded-xl bg-surface p-5 shadow-sm">
          <h2 className="text-center text-base font-semibold">
            {step === 1 ? "Forgot Password?" : "Reset Password"}
          </h2>

          <p className="mt-2 text-center text-xs text-text-secondary">
            {step === 1
              ? "Enter your registered email to receive a reset OTP."
              : "Enter the OTP sent to your email and choose a new password."}
          </p>

          {message && (
            <p className="mt-4 rounded-lg bg-green-50 px-3 py-2 text-xs text-green-700">
              {message}
            </p>
          )}

          <form
            onSubmit={step === 1 ? handleSendOtp : handleResetPassword}
            className="mt-5 space-y-4"
          >
            <div>
              <label className="mb-1 block text-xs font-medium text-text-secondary">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your registered email"
                required
                disabled={loading || step === 2}
                className="w-full rounded-lg border border-border bg-surface-muted px-3 py-3 text-sm outline-none focus:border-primary disabled:opacity-60"
              />
            </div>

            {step === 2 && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-medium text-text-secondary">
                    6-digit OTP
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    pattern="[0-9]{6}"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                    placeholder="Enter OTP"
                    required
                    className="w-full rounded-lg border border-border bg-surface-muted px-3 py-3 text-sm outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-text-secondary">
                    New Password
                  </label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    minLength={8}
                    maxLength={72}
                    autoComplete="new-password"
                    placeholder="Enter new password"
                    required
                    className="w-full rounded-lg border border-border bg-surface-muted px-3 py-3 text-sm outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-text-secondary">
                    Confirm New Password
                  </label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    minLength={8}
                    maxLength={72}
                    autoComplete="new-password"
                    placeholder="Confirm new password"
                    required
                    className="w-full rounded-lg border border-border bg-surface-muted px-3 py-3 text-sm outline-none focus:border-primary"
                  />
                </div>
              </>
            )}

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
              isLoading={loading}
              loadingText={
                step === 1 ? "Sending OTP..." : "Resetting password..."
              }
              className="w-full rounded-lg bg-primary py-3 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-60"
            >
              {step === 1 ? "Send OTP" : "Reset Password"}
            </LoadingButton>
          </form>

          {step === 2 && (
            <button
              type="button"
              onClick={() => {
                setStep(1);
                setMessage("");
                setError("");
              }}
              className="mt-4 w-full text-center text-xs font-medium text-primary"
            >
              Change email address
            </button>
          )}

          <p className="mt-6 text-center text-sm text-text-secondary">
            Remember your password?{" "}
            <Link
              href="/login"
              className="font-semibold text-primary hover:underline"
            >
              Sign in
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
