"use client";

import { useState } from "react";
import LoadingButton from "@/components/ui/LoadingButton";
import { useAppDispatch } from "@/lib/store/hooks";
import { changePassword } from "@/lib/store/features/auth/authThunks";
import { useLanguage } from "@/providers/LanguageProvider";
import { useToast } from "@/providers/ToastProvider";

interface ChangePasswordModalProps {
  onClose: () => void;
  onChanged: () => void;
}

export default function ChangePasswordModal({
  onClose,
  onChanged,
}: ChangePasswordModalProps) {
  const { t } = useLanguage();
  const { showToast } = useToast();
  const dispatch = useAppDispatch();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (newPassword.length < 8 || newPassword.length > 72) {
      setError(t.profilePage.passwordLengthRangeError);
      return;
    }

    if (newPassword !== confirmPassword) {
      setError(t.profilePage.passwordsDoNotMatch);
      return;
    }

    if (currentPassword === newPassword) {
      setError(t.profilePage.passwordMustDiffer);
      return;
    }

    setIsSaving(true);

    try {
      await dispatch(
        changePassword({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      ).unwrap();

      showToast({
        variant: "success",
        title: t.profilePage.passwordChangedSuccess,
        description: t.profilePage.passwordChangedToastDesc,
      });

      onChanged();
    } catch (err) {
      const message =
        typeof err === "string" ? err : t.profilePage.passwordChangeFailed;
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

  const inputClass =
    "w-full rounded-lg border border-border bg-background px-3 py-2.5 pe-16 text-sm outline-none focus:border-[#0F5A3E]";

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

        <p className="mt-2 text-sm text-text-secondary">
          {t.profilePage.changePasswordDesc}
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {[
            {
              key: "current",
              label: t.profilePage.currentPasswordLabel,
              placeholder: t.profilePage.currentPasswordPlaceholder,
              value: currentPassword,
              setter: setCurrentPassword,
              autoComplete: "current-password",
            },
            {
              key: "new",
              label: t.profilePage.newPasswordLabel,
              placeholder: t.profilePage.newPasswordPlaceholder,
              value: newPassword,
              setter: setNewPassword,
              autoComplete: "new-password",
            },
            {
              key: "confirm",
              label: t.profilePage.confirmPasswordLabel,
              placeholder: t.profilePage.confirmPasswordPlaceholder,
              value: confirmPassword,
              setter: setConfirmPassword,
              autoComplete: "new-password",
            },
          ].map((field) => (
            <div key={field.key}>
              <label className="mb-1 block text-sm font-medium">
                {field.label}
              </label>

              <div className="relative">
                <input
                  type={showPasswords ? "text" : "password"}
                  value={field.value}
                  onChange={(e) => field.setter(e.target.value)}
                  placeholder={field.placeholder}
                  autoComplete={field.autoComplete}
                  required
                  className={inputClass}
                />

                <button
                  type="button"
                  onClick={() => setShowPasswords((prev) => !prev)}
                  aria-label={
                    showPasswords
                      ? t.profilePage.hidePassword
                      : t.profilePage.showPassword
                  }
                  className="end-3 absolute top-1/2 -translate-y-1/2 text-xs font-medium text-[#0F5A3E]"
                >
                  {showPasswords
                    ? t.profilePage.hidePassword
                    : t.profilePage.showPassword}
                </button>
              </div>
            </div>
          ))}

          <p className="text-xs text-text-secondary">
            {t.profilePage.passwordRuleHint}
          </p>

          {error && (
            <p role="alert" className="text-sm text-red-600">
              {error}
            </p>
          )}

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
              className="flex-1 rounded-xl bg-[#0F5A3E] py-3 text-sm font-semibold text-white disabled:opacity-60"
            >
              {t.profilePage.changePasswordTitle}
            </LoadingButton>
          </div>
        </form>
      </div>
    </div>
  );
}
