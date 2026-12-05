"use client";

import { useState } from "react";
import ProfileIdentityCard from "./ProfileIdentityCard";
import BatchAttendanceSection, {
  type BatchAttendance,
} from "./BatchAttendanceSection";
import PersonalInformationCard from "./PersonalInformationCard";
import FacultySettings from "./FacultySettings";
import { useRouter } from "next/navigation";
import { useAppDispatch } from "@/lib/store/hooks";
import { logoutUser } from "@/lib/store/features/auth/authThunks";

const sampleBatches: BatchAttendance[] = [
  {
    id: 1,
    name: "Batch 1",
    timing: "09:00 AM – 10:30 AM",
    presentDays: 24,
    totalDays: 26,
    leaves: 2,
  },
  {
    id: 2,
    name: "Batch 2",
    timing: "10:30 AM – 12:00 PM",
    presentDays: 25,
    totalDays: 26,
    leaves: 1,
  },
  {
    id: 3,
    name: "Batch 3",
    timing: "12:00 PM – 01:30 PM",
    presentDays: 23,
    totalDays: 26,
    leaves: 3,
  },
];

export default function ProfileScreen() {
  const [month, setMonth] = useState("2026-12");
  const router = useRouter();
  const dispatch = useAppDispatch();

  const handleSignOut = async () => {
    await dispatch(logoutUser());
    router.replace("/login");
  };

  const handleViewLog = (batchId: number) => {
    window.alert(
      `Attendance log for Batch ${batchId} will be connected later.`,
    );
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
        batchCount={3}
        daysConducted={24}
        attendancePercentage={92}
      />

      <BatchAttendanceSection
        month={month}
        batches={sampleBatches}
        onMonthChange={setMonth}
        onViewLog={handleViewLog}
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
      />
    </div>
  );
}
