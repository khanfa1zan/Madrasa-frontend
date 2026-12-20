"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bell,
  UserRound,
  ChevronDown,
  Settings,
  LockKeyhole,
  LogOut,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useAppDispatch } from "@/lib/store/hooks";
import { logoutUser } from "@/lib/store/features/auth/authThunks";
import EditProfileModal from "@/components/teacher/profile/EditProfileModal";
import LanguageToggle from "@/components/ui/LanguageToggle";
import { apiRequest } from "@/lib/api/api-client";
import { useLanguage } from "@/providers/LanguageProvider";

interface UserProfile {
  id: number;
  fullName: string;
  email: string;
  role: string;
}

interface RegistrationRequest {
  id: number;
  fullName: string;
  email: string;
  createdAt: string;
}

export default function SuperAdminNavbar() {
  const { t } = useLanguage();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [pendingRequestsCount, setPendingRequestsCount] = useState(0);

  // Fetch pending registration requests count & prefetch requests route
  useEffect(() => {
    router.prefetch("/super-admin/registration-requests");

    async function fetchPendingRequests() {
      try {
        const data = await apiRequest<RegistrationRequest[]>(
          "/api/super-admin/registration-requests",
        );
        setPendingRequestsCount(data.length);
      } catch (err) {
        console.error("Failed to fetch registration requests:", err);
      }
    }

    fetchPendingRequests();

    const handleCountUpdate = (event: Event) => {
      const customEvent = event as CustomEvent<{ count: number }>;
      if (typeof customEvent.detail?.count === "number") {
        setPendingRequestsCount(customEvent.detail.count);
      } else {
        void fetchPendingRequests();
      }
    };

    window.addEventListener(
      "madrasa:registration-requests-updated",
      handleCountUpdate,
    );

    // Poll for updates every 30 seconds
    const interval = setInterval(fetchPendingRequests, 30000);

    return () => {
      clearInterval(interval);
      window.removeEventListener(
        "madrasa:registration-requests-updated",
        handleCountUpdate,
      );
    };
  }, [router]);

  const handleEditProfile = async () => {
    setIsProfileOpen(false);
    setIsLoadingProfile(true);

    try {
      const response = await apiRequest<UserProfile>("/api/users/me");
      setProfile(response);
      setIsEditProfileOpen(true);
    } catch (err) {
      window.alert(
        err instanceof Error ? err.message : t.profilePage.failedToLoadProfile,
      );
    } finally {
      setIsLoadingProfile(false);
    }
  };

  const handleSignOut = async () => {
    setIsProfileOpen(false);

    await dispatch(logoutUser());

    router.replace("/login");
  };

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target as Node)
      ) {
        setIsProfileOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <>
      <header className="relative z-40 border-b border-border bg-surface/95 backdrop-blur-xl">
        <div className="flex h-16 items-center justify-between fix">
          {/* Brand */}
          {/* <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-lg font-bold text-white">
              M
            </div>

            <div>
              <h1 className="text-sm font-bold text-text-primary sm:text-base">
                {t.common.madrasaName}
              </h1>
              <p className="text-[10px] text-text-muted sm:text-xs">
                {t.common.managementSystem}
              </p>
            </div>
          </div> */}

          {/* Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageToggle />

            <Link
              href="/super-admin/registration-requests"
              prefetch
              aria-label={t.nav.registrationRequests}
              className="relative flex h-10 w-10 items-center justify-center rounded-full text-text-muted transition hover:bg-background hover:text-primary"
            >
              <Bell size={21} strokeWidth={1.8} />
              {pendingRequestsCount > 0 && (
                <span className="absolute end-0 top-0 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                  {pendingRequestsCount > 99 ? "99+" : pendingRequestsCount}
                </span>
              )}
            </Link>

            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setIsProfileOpen((prev) => !prev)}
                aria-expanded={isProfileOpen}
                aria-label="Open profile menu"
                className="flex items-center gap-2 rounded-full border border-border p-1.5 transition hover:bg-background"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-white">
                  <UserRound size={17} />
                </span>

                <ChevronDown
                  size={15}
                  className={`hidden text-text-muted transition-transform sm:block ${
                    isProfileOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {isProfileOpen && (
                <div className="absolute end-0 top-12 z-50 w-56 overflow-hidden rounded-xl border border-border bg-surface p-2 text-start shadow-xl">
                  <p className="px-3 py-2 text-xs font-semibold text-text-muted">
                    {t.nav.myAccount}
                  </p>

                  <button
                    type="button"
                    onClick={handleEditProfile}
                    disabled={isLoadingProfile}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-start text-sm text-text-primary transition hover:bg-background disabled:opacity-50"
                  >
                    <Settings size={17} />
                    {isLoadingProfile ? t.common.loading : t.nav.editProfile}
                  </button>

                  <button
                    type="button"
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-start text-sm text-text-primary transition hover:bg-background"
                  >
                    <LockKeyhole size={17} />
                    {t.nav.resetPassword}
                  </button>

                  <div className="my-1 border-t border-border" />

                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-start text-sm font-medium text-red-600 transition hover:bg-red-50"
                  >
                    <LogOut size={17} />
                    {t.nav.signOut}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {isEditProfileOpen && profile && (
        <EditProfileModal
          profile={profile}
          onClose={() => setIsEditProfileOpen(false)}
          onUpdated={setProfile}
        />
      )}
    </>
  );
}
