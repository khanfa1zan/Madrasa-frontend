"use client";

import LoadingButton from "@/components/ui/LoadingButton";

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
  return (
    <section className="space-y-4">
      <div className="rounded-xl border border-border bg-surface p-4 shadow-sm">
        <h2 className="text-base font-bold">Taleemi Nizam & Records</h2>
        <p className="mt-2 text-sm leading-6 text-text-secondary">
          Your teaching assignments and attendance records are maintained by the
          Madrasa administration.
        </p>
      </div>

      <div className="rounded-xl border border-border bg-surface p-4 shadow-sm">
        <h2 className="text-base font-bold">Faculty Settings</h2>

        <button
          type="button"
          onClick={onEditProfile}
          className="mt-3 flex w-full items-center justify-between border-b border-border py-3 text-left"
        >
          <span className="text-sm font-medium">Edit Profile Info</span>
          <span className="text-text-muted">→</span>
        </button>

        <button
          type="button"
          onClick={onChangePassword}
          className="flex w-full items-center justify-between py-3 text-left"
        >
          <span className="text-sm font-medium">
            Change Security PIN / Password
          </span>
          <span className="text-text-muted">→</span>
        </button>
      </div>

      <LoadingButton
        type="button"
        isLoading={isSigningOut}
        loadingText="Signing out..."
        onClick={onSignOut}
        className="w-full rounded-xl border border-red-200 bg-surface py-3 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-60"
      >
        Sign Out from Faculty Account
      </LoadingButton>
    </section>
  );
}
