"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api/api-client";
import { useAppDispatch } from "@/lib/store/hooks";
import { logoutUser } from "@/lib/store/features/auth/authThunks";
import { usePageTransition } from "@/providers/PageTransitionProvider";
import { useLanguage } from "@/providers/LanguageProvider";
import AdminEditProfileModal from "./AdminEditProfileModal";
import AdminChangePasswordModal from "./AdminChangePasswordModal";
import { Skeleton } from "@/components/ui/Skeleton";
import LoadingButton from "@/components/ui/LoadingButton";
import { APP_ROUTES } from "@/lib/constants/routes";

interface UserProfile {
  id: number;
  fullName: string;
  email: string;
  role: string;
}

export default function AdminProfileScreen() {
  const { t } = useLanguage();
  const dispatch = useAppDispatch();
  const { navigateWithTransition } = usePageTransition();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState("");
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const response = await apiRequest<UserProfile>("/api/users/me");
        setProfile(response);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : t.profilePage.failedToLoadProfile,
        );
      } finally {
        setIsLoadingProfile(false);
      }
    };
    loadProfile();
  }, [t.profilePage.failedToLoadProfile]);

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await dispatch(logoutUser());
      navigateWithTransition(APP_ROUTES.LOGIN, { method: "replace" });
    } finally {
      setIsSigningOut(false);
    }
  };

  const adminLabel = t.profilePage.adminRoleLabel;
  const idLabel = profile ? `MA-${String(profile.id).padStart(3, "0")}` : "—";

  return (
    <div className="space-y-6 pb-6">
      {/* Identity card */}
      <div className="rounded-2xl bg-primary p-5 text-white shadow-lg">
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white/20 text-2xl font-bold">
            {isLoadingProfile
              ? "?"
              : (profile?.fullName?.[0]?.toUpperCase() ?? "A")}
          </div>
          <div className="min-w-0 flex-1">
            {isLoadingProfile ? (
              <div className="space-y-2">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-3 w-24" />
              </div>
            ) : (
              <>
                <h2 className="truncate text-lg font-bold">
                  {profile?.fullName ?? adminLabel}
                </h2>
                <p className="text-sm text-primary-light">{adminLabel}</p>
                <p className="mt-1 text-xs text-primary-light">{idLabel}</p>
              </>
            )}
          </div>
        </div>
      </div>

      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {/* Personal information */}
      <div className="rounded-xl border border-border bg-surface shadow-sm">
        <div className="border-b border-border px-4 py-3">
          <h3 className="text-sm font-bold">
            {t.profilePage.personalInformation}
          </h3>
        </div>

        <div className="divide-y divide-border">
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <span className="text-xs text-text-muted">
              {t.profilePage.fullNameLabel}
            </span>
            {isLoadingProfile ? (
              <Skeleton className="h-4 w-32" />
            ) : (
              <span className="text-sm font-medium">
                {profile?.fullName ?? "—"}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <span className="text-xs text-text-muted">
              {t.profilePage.emailAddressLabel}
            </span>
            {isLoadingProfile ? (
              <Skeleton className="h-4 w-40" />
            ) : (
              <span className="max-w-[200px] truncate text-sm font-medium">
                {profile?.email ?? "—"}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <span className="text-xs text-text-muted">
              {t.profilePage.roleLabel}
            </span>
            <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
              {adminLabel}
            </span>
          </div>
        </div>
      </div>

      {/* Settings */}
      <div className="rounded-xl border border-border bg-surface shadow-sm">
        <div className="border-b border-border px-4 py-3">
          <h3 className="text-sm font-bold">{t.profilePage.settingsTitle}</h3>
        </div>

        <div className="divide-y divide-border">
          <button
            type="button"
            onClick={() => setIsEditProfileOpen(true)}
            disabled={!profile}
            className="flex w-full items-center justify-between px-4 py-3 text-start transition hover:bg-surface-muted disabled:opacity-50"
          >
            <div>
              <p className="text-sm font-medium">
                {t.profilePage.editProfileInfo}
              </p>
              <p className="mt-0.5 text-xs text-text-muted">
                {t.profilePage.editProfileSubtitle}
              </p>
            </div>
            <span className="text-text-muted rtl:rotate-180">›</span>
          </button>

          <button
            type="button"
            onClick={() => setIsChangePasswordOpen(true)}
            className="flex w-full items-center justify-between px-4 py-3 text-start transition hover:bg-surface-muted"
          >
            <div>
              <p className="text-sm font-medium">
                {t.profilePage.changePassword}
              </p>
              <p className="mt-0.5 text-xs text-text-muted">
                {t.profilePage.changePasswordSubtitle}
              </p>
            </div>
            <span className="text-text-muted rtl:rotate-180">›</span>
          </button>

          <div className="px-4 py-3">
            <LoadingButton
              type="button"
              isLoading={isSigningOut}
              loadingText={t.profilePage.signingOut}
              onClick={handleSignOut}
              className="w-full rounded-xl border border-red-200 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
            >
              {t.nav.signOut}
            </LoadingButton>
          </div>
        </div>
      </div>

      {isEditProfileOpen && profile && (
        <AdminEditProfileModal
          profile={profile}
          onClose={() => setIsEditProfileOpen(false)}
          onUpdated={setProfile}
        />
      )}

      {isChangePasswordOpen && (
        <AdminChangePasswordModal
          onClose={() => setIsChangePasswordOpen(false)}
        />
      )}
    </div>
  );
}
