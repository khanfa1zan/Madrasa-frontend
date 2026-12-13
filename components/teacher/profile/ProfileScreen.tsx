"use client";

import { useEffect, useState } from "react";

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
import { usePageTransition } from "@/providers/PageTransitionProvider";

function getCurrentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export default function ProfileScreen() {
  const [month, setMonth] = useState(getCurrentMonth());
  const [batches, setBatches] = useState<Batch[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState<number | null>(null);
  const [attendance, setAttendance] = useState<TeacherMonthlyAttendance[]>([]);
  const [isLoadingBatches, setIsLoadingBatches] = useState(true);
  const [isLoadingAttendance, setIsLoadingAttendance] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [error, setError] = useState("");

  const { navigateWithTransition } = usePageTransition();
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
          err instanceof Error ? err.message : "Unable to load batches.",
        );
      } finally {
        setIsLoadingBatches(false);
      }
    };

    loadBatches();
  }, []);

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
          err instanceof Error ? err.message : "Unable to load attendance.",
        );
      } finally {
        setIsLoadingAttendance(false);
      }
    };

    loadAttendance();
  }, [selectedBatchId, month]);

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
    window.alert("Edit Profile will be implemented later.");
  };

  const handleChangePassword = () => {
    window.alert("Change Password will be implemented later.");
  };

  return (
    <div className="space-y-6 pb-6">
      <ProfileIdentityCard
        teacherName="Hazrat Teacher"
        designation="Faculty Member"
        teacherId="MT-001"
        batchCount={batches.length}
        daysConducted={0}
        attendancePercentage={0}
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
        fullName="Hazrat Teacher"
        phone="+91 98765 43210"
        email="teacher@example.com"
        address="Madrasa-e-Taiba"
      />

      <FacultySettings
        onEditProfile={handleEditProfile}
        onChangePassword={handleChangePassword}
        onSignOut={handleSignOut}
        isSigningOut={isSigningOut}
      />
    </div>
  );
}
