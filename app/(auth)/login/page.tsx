"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { loginUser } from "@/lib/store/features/auth/authThunks";
import { useAppDispatch, useAppSelector } from "@/lib/store/hooks";

export default function LoginPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();

  const { status, error } = useAppSelector((state) => state.auth);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const isLoading = status === "loading";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    console.log("LOGIN FORM SUBMITTED");
    try {
      const result = await dispatch(
        loginUser({
          email: email.trim(),
          password,
        }),
      ).unwrap();

      switch (result.user.role) {
        case "TEACHER":
          router.replace("/teacher");
          break;

        case "ADMIN":
          router.replace("/admin");
          break;

        case "SUPER_ADMIN":
          router.replace("/super-admin");
          break;
      }
    } catch {
      // Error is managed by authSlice.
    }
  }

  return (
    <main className="min-h-screen flex justify-center bg-background px-4 py-3">
      <div className="w-full max-w-[440px]">
        <header className="flex items-center justify-between rounded-xl bg-primary px-4 py-4 text-white shadow-sm">
          <div>
            <h1 className="text-base font-semibold">Madrasa-e-Taiba</h1>
            <p className="mt-1 text-xs text-primary-light">Teacher Portal</p>
          </div>

          <span className="rounded-full bg-white/15 px-3 py-1 text-[10px] font-semibold tracking-wide">
            SIGN IN
          </span>
        </header>

        <section className="mt-4 rounded-xl bg-surface p-5 shadow-sm">
          <h2 className="text-base font-semibold">Sign In</h2>

          <p className="mt-1 text-xs text-text-secondary">
            Welcome back! Please enter your details.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="email"
                className="mb-1 block text-xs font-medium text-text-secondary"
              >
                Email Address
              </label>

              <input
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Enter your email address"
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
                Password
              </label>

              <div className="flex items-center rounded-lg border border-border bg-surface-muted focus-within:border-primary">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  disabled={isLoading}
                  className="w-full bg-transparent px-3 py-3 text-sm outline-none disabled:opacity-60"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="px-3 text-xs font-medium text-text-muted"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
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

            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-lg bg-primary py-3 text-sm font-semibold text-white transition hover:bg-primary-dark active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? "Signing in..." : "Sign In →"}
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}
