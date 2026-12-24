"use client";

import { useLanguage } from "@/providers/LanguageProvider";

interface ProfileIdentityCardProps {
  teacherName: string;
  designation: string;
  teacherId: string;
  batchCount: number;
  daysConducted: number;
  attendancePercentage: number;
}

export default function ProfileIdentityCard({
  teacherName,
  designation,
  teacherId,
  batchCount,
  daysConducted,
  attendancePercentage,
}: ProfileIdentityCardProps) {
  const { t } = useLanguage();

  return (
    <section className="relative overflow-hidden rounded-xl bg-surface p-5 shadow-sm">
      <div className="absolute -end-10 -top-10 h-36 w-36 rounded-full bg-primary/5" />

      <div className="relative flex flex-col items-center text-center">
        <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-primary-light bg-primary text-2xl font-bold text-white">
          {teacherName
            .split(" ")
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0])
            .join("")
            .toUpperCase()}
        </div>

        <span className="mt-3 rounded-full bg-primary-light px-3 py-1 text-[10px] font-bold uppercase tracking-wide text-primary">
          {t.profilePage.verifiedFaculty}
        </span>

        <h2 className="mt-2 text-lg font-bold">{teacherName}</h2>

        <p className="mt-1 text-sm font-medium text-primary">{designation}</p>

        <p className="mt-2 text-xs text-text-muted">
          {t.common.madrasaName} · {t.profilePage.idPrefix} {teacherId}
        </p>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-2 rounded-lg bg-surface-muted p-3 text-center">
        <div>
          <p className="text-xl font-bold text-primary">{batchCount}</p>
          <p className="mt-1 text-[10px] text-text-muted">
            {t.profilePage.assignedBatchesLabel}
          </p>
        </div>

        <div>
          <p className="text-xl font-bold text-primary">{daysConducted}</p>
          <p className="mt-1 text-[10px] text-text-muted">
            {t.profilePage.daysPresent}
          </p>
        </div>

        <div>
          <p className="text-xl font-bold text-primary">
            {attendancePercentage}%
          </p>
          <p className="mt-1 text-[10px] text-text-muted">
            {t.profilePage.myAttendancePercent}
          </p>
        </div>
      </div>
    </section>
  );
}
