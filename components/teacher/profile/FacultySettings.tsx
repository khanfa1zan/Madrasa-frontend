"use client";

import LoadingButton from "@/components/ui/LoadingButton";
import { useLanguage } from "@/providers/LanguageProvider";

interface FacultySettingsProps {
  onEditProfile: () => void;
  onChangePassword: () => void;
  onSignOut: () => void;
  isSigningOut?: boolean;
}

export default function FacultySettings({
  onEditProfile,
  onChangePassword,
  onSignOut,
  isSigningOut = false,
}: FacultySettingsProps) {
  const { t } = useLanguage();

  return (
    <section className="space-y-4">
      <div className="rounded-xl border border-border bg-surface p-4 shadow-sm">
        <h2 className="text-base font-bold">{t.profilePage.taleemiTitle}</h2>
        <p className="mt-2 text-sm leading-6 text-text-secondary">
          {t.profilePage.taleemiDesc}
        </p>
      </div>

      <div className="rounded-xl border border-border bg-surface p-4 shadow-sm">
        <h2 className="text-base font-bold">{t.profilePage.facultySettings}</h2>

        <button
          type="button"
          onClick={onEditProfile}
          className="mt-3 flex w-full items-center justify-between border-b border-border py-3 text-start"
        >
          <span className="text-sm font-medium">
            {t.profilePage.editProfileInfo}
          </span>
          <span className="text-text-muted rtl:rotate-180">→</span>
        </button>

        <button
          type="button"
          onClick={onChangePassword}
          className="flex w-full items-center justify-between py-3 text-start"
        >
          <span className="text-sm font-medium">
            {t.profilePage.changePassword}
          </span>
          <span className="text-text-muted rtl:rotate-180">→</span>
        </button>
      </div>

      <LoadingButton
        type="button"
        isLoading={isSigningOut}
        loadingText={t.profilePage.signingOut}
        onClick={onSignOut}
        className="w-full rounded-xl border border-red-200 bg-surface py-3 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
      >
        {t.profilePage.signOutAccount}
      </LoadingButton>
    </section>
  );
}
