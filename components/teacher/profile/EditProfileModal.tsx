"use client";

import { useState } from "react";
import { apiRequest } from "@/lib/api/api-client";
import LoadingButton from "@/components/ui/LoadingButton";
import { useAppDispatch } from "@/lib/store/hooks";
import { updateUserProfileName } from "@/lib/store/features/auth/authSlice";
import { useLanguage } from "@/providers/LanguageProvider";
import { useToast } from "@/providers/ToastProvider";

interface UserProfile {
  id: number;
  fullName: string;
  email: string;
  role: string;
}

interface EditProfileModalProps {
  profile: UserProfile;
  onClose: () => void;
  onUpdated: (profile: UserProfile) => void;
}

export default function EditProfileModal({
  profile,
  onClose,
  onUpdated,
}: EditProfileModalProps) {
  const { t } = useLanguage();
  const { showToast } = useToast();
  const dispatch = useAppDispatch();
  const [fullName, setFullName] = useState(profile.fullName);
  const [email, setEmail] = useState(profile.email);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName || !trimmedEmail) {
      setError(t.profilePage.fullNameAndEmailRequired);
      return;
    }

    setIsSaving(true);

    try {
      const updatedProfile = await apiRequest<UserProfile>("/api/users/me", {
        method: "PUT",
        body: JSON.stringify({
          fullName: trimmedName,
          email: trimmedEmail,
        }),
      });

      dispatch(updateUserProfileName(updatedProfile.fullName));
      showToast({
        variant: "success",
        title: t.profilePage.profileUpdatedToastTitle,
        description: t.profilePage.profileUpdatedToastDesc,
      });
      onUpdated(updatedProfile);
      onClose();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : t.profilePage.failedToUpdateProfile;
      setError(message);
      showToast({
        variant: "error",
        title: t.profilePage.failedToUpdateProfile,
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
          <h2 className="text-lg font-bold">{t.profilePage.editProfileTitle}</h2>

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
              {t.profilePage.fullNameLabel}
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={t.profilePage.fullNamePlaceholder}
              required
              maxLength={100}
              className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-[#0F5A3E]"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">
              {t.profilePage.emailAddressLabel}
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t.profilePage.emailPlaceholder}
              required
              maxLength={254}
              className="w-full rounded-lg border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-[#0F5A3E]"
            />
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
              loadingText={t.profilePage.savingProfile}
              className="flex-1 rounded-xl bg-[#0F5A3E] py-3 text-sm font-semibold text-white disabled:opacity-60"
            >
              {t.profilePage.updateProfileCta}
            </LoadingButton>
          </div>
        </form>
      </div>
    </div>
  );
}
