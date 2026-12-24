"use client";

import { useEffect, useState } from "react";
import EditProfileModal from "./EditProfileModal";

import ProfileIdentityCard from "./ProfileIdentityCard";
import BatchAttendanceSection, {
  type Batch,
  type TeacherMonthlyAttendance,
} from "./BatchAttendanceSection";
import PersonalInformationCard from "./PersonalInformationCard";
import FacultySettings from "./FacultySettings";

import { apiRequest } from "@/lib/api/api-client";
import { APP_ROUTES } from "@/lib/constants/routes";
import { useAppDispatch } from "@/lib/store/hooks";
import { logoutUser } from "@/lib/store/features/auth/authThunks";
import { useLanguage } from "@/providers/LanguageProvider";
import { usePageTransition } from "@/providers/PageTransitionProvider";
import ChangePasswordModal from "./ChangePasswordModal";

function getCurrentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

interface UserProfile {
  id: number;
  fullName: string;
  email: string;
  role: string;
}

export default function ProfileScreen() {
  const { t } = useLanguage();
  const [month, setMonth] = useState(getCurrentMonth());
  const [batches, setBatches] = useState<Batch[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState<number | null>(null);
  const [attendance, setAttendance] = useState<TeacherMonthlyAttendance[]>([]);
  const [isLoadingBatches, setIsLoadingBatches] = useState(true);
  const [isLoadingAttendance, setIsLoadingAttendance] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState("");
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);

  const { navigateWithTransition } = usePageTransition();
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const dispatch = useAppDispatch();

  useEffect(() => {
    const loadBatches = async () => {
      try {
        const response = await apiRequest<Batch[]>("/api/batches/my");
        const activeBatches = response.filter((batch) => batch.isActive);

        setBatches(activeBatches);
        setSelectedBatchId(activeBatches[0]?.id ?? null);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : t.profilePage.failedToLoadBatches,
        );
      } finally {
        setIsLoadingBatches(false);
      }
    };

    loadBatches();
  }, [t.profilePage.failedToLoadBatches]);

  useEffect(() => {
    if (!selectedBatchId) {
      setAttendance([]);
      return;
    }

    const loadAttendance = async () => {
      setIsLoadingAttendance(true);
      setError("");

      try {
        const [year, selectedMonth] = month.split("-");

        const response = await apiRequest<TeacherMonthlyAttendance[]>(
          `/api/teacher-attendance/my/monthly?batchId=${selectedBatchId}&year=${year}&month=${Number(selectedMonth)}`,
        );

        setAttendance(response);
      } catch (err) {
        setAttendance([]);
        setError(
          err instanceof Error
            ? err.message
            : t.profilePage.failedToLoadAttendance,
        );
      } finally {
        setIsLoadingAttendance(false);
      }
    };

    loadAttendance();
  }, [selectedBatchId, month, t.profilePage.failedToLoadAttendance]);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const response = await apiRequest<UserProfile>("/api/users/me");
        setProfile(response);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : t.profilePage.failedToLoadProfile,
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

  const handleEditProfile = () => {
    setIsEditProfileOpen(true);
  };

  const handleChangePassword = () => {
    setIsChangePasswordOpen(true);
  };

  const handlePasswordChanged = () => {
    setIsChangePasswordOpen(false);
    navigateWithTransition(APP_ROUTES.LOGIN, { method: "replace" });
  };

  const today = new Date();
  const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  const recordedAttendance = attendance.filter(
    (item) => item.attendanceDate <= todayIso,
  );
  const presentDays = recordedAttendance.filter(
    (item) => item.status === "PRESENT",
  ).length;
  const workingDays = recordedAttendance.filter(
    (item) => item.status === "PRESENT" || item.status === "ABSENT",
  ).length;
  const attendancePercentage =
    workingDays > 0 ? Math.round((presentDays / workingDays) * 100) : 0;

  return (
    <div className="space-y-6 pb-6">
      <ProfileIdentityCard
        teacherName={
          isLoadingProfile
            ? t.common.loading
            : (profile?.fullName ?? t.common.teacherRole)
        }
        designation={t.profilePage.designation}
        teacherId={
          profile ? `MT-${String(profile.id).padStart(3, "0")}` : "—"
        }
        batchCount={batches.length}
        daysConducted={presentDays}
        attendancePercentage={attendancePercentage}
      />

      <BatchAttendanceSection
        month={month}
        batches={batches}
        selectedBatchId={selectedBatchId}
        attendance={attendance}
        isLoadingBatches={isLoadingBatches}
        isLoadingAttendance={isLoadingAttendance}
        error={error}
        onMonthChange={setMonth}
        onSelectBatch={setSelectedBatchId}
      />

      <PersonalInformationCard
        fullName={profile?.fullName ?? t.common.loading}
        phone="—"
        email={profile?.email ?? t.common.loading}
        address={t.common.madrasaName}
      />

      <FacultySettings
        onEditProfile={handleEditProfile}
        onChangePassword={handleChangePassword}
        onSignOut={handleSignOut}
        isSigningOut={isSigningOut}
      />

      {isEditProfileOpen && profile && (
        <EditProfileModal
          profile={profile}
          onClose={() => setIsEditProfileOpen(false)}
          onUpdated={setProfile}
        />
      )}
      {isChangePasswordOpen && (
        <ChangePasswordModal
          onClose={() => setIsChangePasswordOpen(false)}
          onChanged={handlePasswordChanged}
        />
      )}
    </div>
  );
}
