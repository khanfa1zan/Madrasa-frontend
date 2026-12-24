
"use client";

import { useState } from "react";
import LoadingButton from "@/components/ui/LoadingButton";
import { useAppDispatch } from "@/lib/store/hooks";
import { changePassword } from "@/lib/store/features/auth/authThunks";

interface ChangePasswordModalProps {
  onClose: () => void;
  onChanged: () => void;
}

export default function ChangePasswordModal({
  onClose,
  onChanged,
}: ChangePasswordModalProps) {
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
      setError("New password must be between 8 and 72 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New password and confirm password do not match.");
      return;
    }

    if (currentPassword === newPassword) {
      setError("New password must be different from current password.");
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

      onChanged();
    } catch (err) {
      setError(
        typeof err === "string" ? err : "Unable to change password.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const inputClass =
    "w-full rounded-lg border border-border bg-background px-3 py-2.5 pr-16 text-sm outline-none focus:border-[#0F5A3E]";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-5 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Change Password</h2>

          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="text-xl text-text-muted disabled:opacity-50"
            aria-label="Close"
          >
            &times;
          </button>
        </div>

        <p className="mt-2 text-sm text-text-secondary">
          Enter your current password and choose a new password.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {[
            {
              label: "Current Password",
              value: currentPassword,
              setter: setCurrentPassword,
              autoComplete: "current-password",
            },
            {
              label: "New Password",
              value: newPassword,
              setter: setNewPassword,
              autoComplete: "new-password",
            },
            {
              label: "Confirm New Password",
              value: confirmPassword,
              setter: setConfirmPassword,
              autoComplete: "new-password",
            },
          ].map((field) => (
            <div key={field.label}>
              <label className="mb-1 block text-sm font-medium">
                {field.label}
              </label>

              <div className="relative">
                <input
                  type={showPasswords ? "text" : "password"}
                  value={field.value}
                  onChange={(e) => field.setter(e.target.value)}
                  autoComplete={field.autoComplete}
                  required
                  className={inputClass}
                />

                <button
                  type="button"
                  onClick={() => setShowPasswords((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-[#0F5A3E]"
                >
                  {showPasswords ? "Hide" : "Show"}
                </button>
              </div>
            </div>
          ))}

          <p className="text-xs text-text-secondary">
            New password must contain between 8 and 72 characters.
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
              Cancel
            </button>

            <LoadingButton
              type="submit"
              isLoading={isSaving}
              loadingText="Changing..."
              className="flex-1 rounded-xl bg-[#0F5A3E] py-3 text-sm font-semibold text-white disabled:opacity-60"
            >
              Change Password
            </LoadingButton>
          </div>
        </form>
      </div>
    </div>
  );
}
