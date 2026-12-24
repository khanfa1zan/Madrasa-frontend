"use client";

import { useState } from "react";
import { apiRequest } from "@/lib/api/api-client";
import LoadingButton from "@/components/ui/LoadingButton";
import { useLanguage } from "@/providers/LanguageProvider";
import { useToast } from "@/providers/ToastProvider";

interface AdminChangePasswordModalProps {
  onClose: () => void;
}

export default function AdminChangePasswordModal({
  onClose,
}: AdminChangePasswordModalProps) {
  const { t } = useLanguage();
  const { showToast } = useToast();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const passwordsMatch = newPassword === confirmPassword;
  const newPasswordLongEnough = newPassword.length >= 8;
  const isFormValid =
    currentPassword.length > 0 && newPasswordLongEnough && passwordsMatch;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (!passwordsMatch) {
      setError(t.profilePage.passwordsDoNotMatch);
      return;
    }

    if (!newPasswordLongEnough) {
      setError(t.profilePage.passwordMinLength);
      return;
    }

    setIsSaving(true);

    try {
      await apiRequest<void>("/api/users/me/change-password", {
        method: "POST",
        body: JSON.stringify({
          oldPassword: currentPassword,
          newPassword,
        }),
      });

      showToast({
        variant: "success",
        title: t.profilePage.passwordChangedSuccess,
        description: t.profilePage.passwordChangedToastDesc,
      });

      onClose();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : t.profilePage.passwordChangeFailed;
      setError(message);
      showToast({
        variant: "error",
        title: t.profilePage.passwordChangeFailed,
        description: message,
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-5 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">
            {t.profilePage.changePasswordTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="text-xl text-text-muted disabled:opacity-50"
            aria-label={t.common.close}
          >
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium">
              {t.profilePage.currentPasswordLabel}
            </label>
            <div className="relative">
              <input
                type={showPasswords ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder={t.profilePage.currentPasswordPlaceholder}
                required
                autoComplete="current-password"
                className="w-full rounded-lg border border-border bg-background px-3 py-2.5 pe-16 text-sm outline-none focus:border-primary"
              />
              <button
                type="button"
                onClick={() => setShowPasswords((prev) => !prev)}
                aria-label={
                  showPasswords
                    ? t.profilePage.hidePassword
                    : t.profilePage.showPassword
                }
                className="end-3 absolute top-1/2 -translate-y-1/2 text-xs font-medium text-primary"
              >
                {showPasswords
                  ? t.profilePage.hidePassword
                  : t.profilePage.showPassword}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              {t.profilePage.newPasswordLabel}
            </label>
            <input
              type={showPasswords ? "text" : "password"}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder={t.profilePage.newPasswordPlaceholder}
              required
              minLength={8}
              autoComplete="new-password"
              className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
            />
            {newPassword.length > 0 && !newPasswordLongEnough && (
              <p className="mt-1 text-xs text-red-600">
                {t.profilePage.passwordMinLength}
              </p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              {t.profilePage.confirmPasswordLabel}
            </label>
            <input
              type={showPasswords ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder={t.profilePage.confirmPasswordPlaceholder}
              required
              minLength={8}
              autoComplete="new-password"
              className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary"
            />
            {confirmPassword.length > 0 && !passwordsMatch && (
              <p className="mt-1 text-xs text-red-600">
                {t.profilePage.passwordsDoNotMatch}
              </p>
            )}
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="flex-1 rounded-xl border border-border py-3 text-sm font-semibold disabled:opacity-50"
            >
              {t.common.cancel}
            </button>
            <LoadingButton
              type="submit"
              isLoading={isSaving}
              loadingText={t.profilePage.changingPassword}
              disabled={!isFormValid}
              className="flex-1 rounded-xl bg-primary py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {t.profilePage.changePasswordTitle}
            </LoadingButton>
          </div>
        </form>
      </div>
    </div>
  );
}
