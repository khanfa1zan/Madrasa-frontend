"use client";

import {
  LoadingReveal,
  ProfileSkeleton,
  TableSkeleton,
} from "@/components/ui/Skeleton";
import { useLanguage } from "@/providers/LanguageProvider";

export interface Batch {
  id: number;
  batchName: string;
  startTime: string;
  endTime: string;
  isActive: boolean;
}

export interface TeacherMonthlyAttendance {
  teacherId: number;
  batchId: number;
  attendanceDate: string;
  status: "PRESENT" | "ABSENT" | "H";
}

interface BatchAttendanceSectionProps {
  month: string;
  batches: Batch[];
  selectedBatchId: number | null;
  attendance: TeacherMonthlyAttendance[];
  isLoadingBatches: boolean;
  isLoadingAttendance: boolean;
  error: string;
  onMonthChange: (month: string) => void;
  onSelectBatch: (batchId: number) => void;
}

function formatTime(time: string, locale: string) {
  const [hours, minutes] = time.split(":");
  return new Date(
    2000,
    0,
    1,
    Number(hours),
    Number(minutes),
  ).toLocaleTimeString(locale, {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function getDateLabel(date: string, locale: string) {
  const [year, month, day] = date.split("-").map(Number);
  const value = new Date(year, month - 1, day);

  return {
    day: day.toString().padStart(2, "0"),
    weekday: value.toLocaleDateString(locale, { weekday: "short" }),
  };
}

export default function BatchAttendanceSection({
  month,
  batches,
  selectedBatchId,
  attendance,
  isLoadingBatches,
  isLoadingAttendance,
  error,
  onMonthChange,
  onSelectBatch,
}: BatchAttendanceSectionProps) {
  const { language, t } = useLanguage();
  const locale = language === "ur" ? "ur-PK" : "en-IN";

  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  const recordedDays = attendance.filter(
    (item) => item.attendanceDate <= todayIso,
  );

  const presentDays = recordedDays.filter(
    (item) => item.status === "PRESENT",
  ).length;

  const absentDays = recordedDays.filter(
    (item) => item.status === "ABSENT",
  ).length;

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold">{t.profilePage.myAttendance}</h2>
          <p className="mt-1 text-xs text-text-muted">
            {t.profilePage.viewBatchWise}
          </p>
        </div>

        <input
          type="month"
          value={month}
          onChange={(event) => onMonthChange(event.target.value)}
          aria-label={t.attendancePage.selectMonth}
          className="w-[145px] rounded-lg border border-border bg-surface px-2 py-2 text-xs outline-none focus:border-primary"
        />
      </div>

      {isLoadingBatches ? (
        <ProfileSkeleton />
      ) : batches.length === 0 ? (
        <p className="rounded-xl bg-surface p-5 text-center text-sm text-text-muted">
          {t.profilePage.noAssignedBatches}
        </p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {batches.map((batch) => {
              const isSelected = selectedBatchId === batch.id;

              return (
                <button
                  key={batch.id}
                  type="button"
                  onClick={() => onSelectBatch(batch.id)}
                  className={`rounded-xl border p-4 text-start transition ${
                    isSelected
                      ? "border-primary bg-primary/5"
                      : "border-border bg-surface hover:border-primary/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold">{batch.batchName}</h3>

                    {isSelected && (
                      <span className="text-xs font-semibold text-primary">
                        {t.profilePage.selected}
                      </span>
                    )}
                  </div>

                  <p dir="ltr" className="mt-2 w-fit text-xs text-text-muted">
                    {formatTime(batch.startTime, locale)} –{" "}
                    {formatTime(batch.endTime, locale)}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="rounded-xl border border-border bg-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold">
                  {t.profilePage.attendanceLog}
                </h3>
                <p className="mt-1 text-xs text-text-muted">
                  {batches.find((batch) => batch.id === selectedBatchId)
                    ?.batchName ?? ""}
                </p>
              </div>

              <div className="flex gap-3 text-xs">
                <span className="font-medium text-green-700">
                  {t.profilePage.present}: {presentDays}
                </span>
                <span className="font-medium text-red-600">
                  {t.profilePage.absent}: {absentDays}
                </span>
              </div>
            </div>

            {error && <p className="mt-3 text-xs text-red-600">{error}</p>}

            {isLoadingAttendance ? (
              <div className="mt-4">
                <TableSkeleton
                  rows={2}
                  columns={5}
                  hasSearch={false}
                  label={t.common.loading}
                />
              </div>
            ) : attendance.length === 0 ? (
              !error && (
                <p className="py-6 text-center text-sm text-text-muted">
                  {t.profilePage.noMonthlyAttendance}
                </p>
              )
            ) : (
              <LoadingReveal className="mt-4 overflow-x-auto">
                <table className="w-full min-w-max border-collapse text-center">
                  <thead>
                    <tr>
                      <th className="sticky start-0 z-10 border-b border-border bg-surface px-3 py-3 text-start text-xs font-semibold">
                        {t.profilePage.dateLabel}
                      </th>

                      {attendance.map((item) => {
                        const date = getDateLabel(item.attendanceDate, locale);

                        return (
                          <th
                            key={item.attendanceDate}
                            className="min-w-[58px] border-b border-border px-2 py-3"
                          >
                            <div className="text-xs font-semibold">
                              {date.day}
                            </div>
                            <div className="mt-1 text-[10px] font-normal text-text-muted">
                              {date.weekday}
                            </div>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>

                  <tbody>
                    <tr>
                      <td className="sticky start-0 z-10 border-b border-border bg-surface px-3 py-4 text-start text-xs font-semibold">
                        {t.profilePage.statusLabel}
                      </td>

                      {attendance.map((item) => {
                        const isFuture = item.attendanceDate > todayIso;

                        return (
                          <td
                            key={item.attendanceDate}
                            className="border-b border-border px-2 py-4"
                          >
                            {isFuture ? (
                              <span className="text-xs text-text-muted">—</span>
                            ) : (
                              <span
                                className={`inline-flex min-w-[34px] justify-center rounded-md px-2 py-1 text-[10px] font-bold ${
                                  item.status === "PRESENT"
                                    ? "bg-green-100 text-green-700"
                                    : item.status === "ABSENT"
                                      ? "bg-red-100 text-red-700"
                                      : "bg-gray-100 text-gray-600"
                                }`}
                              >
                                {item.status === "PRESENT"
                                  ? "P"
                                  : item.status === "ABSENT"
                                    ? "A"
                                    : "H"}
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  </tbody>
                </table>
              </LoadingReveal>
            )}

            <div className="mt-4 flex flex-wrap gap-4 text-[11px] text-text-muted">
              <span>
                <strong className="text-green-700">P</strong>{" "}
                {t.profilePage.present}
              </span>
              <span>
                <strong className="text-red-600">A</strong>{" "}
                {t.profilePage.absent}
              </span>
              <span>
                <strong className="text-gray-600">H</strong>{" "}
                {t.profilePage.holiday}
              </span>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
