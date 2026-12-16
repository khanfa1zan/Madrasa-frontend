"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, UserCheck, Users, UserX } from "lucide-react";
import { apiRequest } from "@/lib/api/api-client";
import { LoadingReveal, TableSkeleton } from "@/components/ui/Skeleton";
import { useLanguage } from "@/providers/LanguageProvider";

interface DailyAttendance {
  attendanceDate: string;
  status: "PRESENT" | "ABSENT" | "H";
}

interface TeacherAttendance {
  teacherId: number;
  teacherName: string;
  batchId: number;
  batchName: string;
  attendance: DailyAttendance[];
}

type FilterMode = "MONTH" | "DATE";

function getLocalDate(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function TeacherAttendanceReport({
  batchId,
}: {
  batchId: number;
}) {
  const { language, t } = useLanguage();
  const locale = language === "ur" ? "ur-PK" : "en-IN";
  const today = getLocalDate();
  const [filterMode, setFilterMode] = useState<FilterMode>("MONTH");
  const [month, setMonth] = useState(() => today.slice(0, 7));
  const [selectedDate, setSelectedDate] = useState(() => today);
  const [teachers, setTeachers] = useState<TeacherAttendance[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const activeYearMonth =
    filterMode === "DATE" ? selectedDate.slice(0, 7) : month;

  const loadAttendance = useCallback(async () => {
    if (!batchId || !activeYearMonth) return;

    setLoading(true);
    setError("");

    try {
      const [year, selectedMonth] = activeYearMonth.split("-");

      const response = await apiRequest<TeacherAttendance[]>(
        `/api/teacher-attendance/admin/batch/${batchId}/monthly?year=${year}&month=${Number(selectedMonth)}`,
      );

      setTeachers(Array.isArray(response) ? response : []);
    } catch (err) {
      setTeachers([]);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load teacher attendance.",
      );
    } finally {
      setLoading(false);
    }
  }, [batchId, activeYearMonth]);

  useEffect(() => {
    void loadAttendance();
  }, [loadAttendance]);

  const dateSummary = useMemo(() => {
    if (filterMode !== "DATE") return null;

    const isFuture = selectedDate > today;
    const rows = teachers.map((teacher) => {
      const record = teacher.attendance.find(
        (item) => item.attendanceDate === selectedDate,
      );

      return {
        teacherId: teacher.teacherId,
        teacherName: teacher.teacherName,
        batchName: teacher.batchName,
        status: isFuture ? null : (record?.status ?? null),
      };
    });

    const present = rows.filter((row) => row.status === "PRESENT").length;
    const absent = rows.filter((row) => row.status === "ABSENT").length;

    return { rows, present, absent, isFuture };
  }, [filterMode, selectedDate, teachers, today]);

  const monthlyTotals = useMemo(() => {
    let present = 0;
    let absent = 0;

    for (const teacher of teachers) {
      for (const item of teacher.attendance) {
        if (item.attendanceDate > today) continue;
        if (item.status === "PRESENT") present += 1;
        if (item.status === "ABSENT") absent += 1;
      }
    }

    return {
      totalTeachers: teachers.length,
      present,
      absent,
    };
  }, [teachers, today]);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-text-primary">
            {t.attendancePage.teacherReportTitle}
          </h2>
          <p className="mt-1 text-xs text-text-muted">
            {t.attendancePage.teacherReportSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-border bg-surface p-0.5">
            <button
              type="button"
              onClick={() => setFilterMode("MONTH")}
              className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition ${
                filterMode === "MONTH"
                  ? "bg-primary text-white"
                  : "text-text-muted hover:text-primary"
              }`}
            >
              {t.attendancePage.monthMode}
            </button>
            <button
              type="button"
              onClick={() => setFilterMode("DATE")}
              className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition ${
                filterMode === "DATE"
                  ? "bg-primary text-white"
                  : "text-text-muted hover:text-primary"
              }`}
            >
              {t.attendancePage.dateMode}
            </button>
          </div>

          {filterMode === "MONTH" ? (
            <input
              type="month"
              value={month}
              max={today.slice(0, 7)}
              onChange={(event) => setMonth(event.target.value)}
              aria-label="Filter by month"
              className="w-[145px] rounded-lg border border-border bg-surface px-2.5 py-2 text-xs outline-none focus:border-primary"
            />
          ) : (
            <input
              type="date"
              value={selectedDate}
              max={today}
              onChange={(event) => setSelectedDate(event.target.value)}
              aria-label="Filter by date"
              className="w-[145px] rounded-lg border border-border bg-surface px-2.5 py-2 text-xs outline-none focus:border-primary"
            />
          )}
        </div>
      </div>

      {loading ? (
        <TableSkeleton
          rows={3}
          columns={6}
          hasSearch={false}
          label="Loading teacher attendance..."
        />
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadAttendance()}
            className="ms-2 font-semibold underline"
          >
            {t.common.retry}
          </button>
        </div>
      ) : teachers.length === 0 ? (
        <div className="rounded-xl border border-border bg-surface p-6 text-center text-sm text-text-muted">
          {t.attendancePage.noTeacherRecords}
        </div>
      ) : filterMode === "DATE" && dateSummary ? (
        <LoadingReveal className="space-y-4">
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            <div className="rounded-2xl border border-border bg-surface p-3.5 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">
                  {t.attendancePage.teachersMetric}
                </p>
                <Users size={15} className="hidden text-primary sm:block" />
              </div>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-text-primary">
                {dateSummary.rows.length}
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/70 p-3.5 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-primary-dark">
                  {t.attendancePage.presentMetric}
                </p>
                <UserCheck
                  size={15}
                  className="hidden text-primary sm:block"
                />
              </div>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-primary">
                {dateSummary.present}
              </p>
            </div>

            <div className="rounded-2xl border border-rose-200/80 bg-rose-50/70 p-3.5 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-rose-700">
                  {t.attendancePage.absentMetric}
                </p>
                <UserX size={15} className="hidden text-rose-600 sm:block" />
              </div>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-rose-600">
                {dateSummary.absent}
              </p>
            </div>
          </div>

          {dateSummary.isFuture ? (
            <div className="rounded-xl border border-border bg-surface p-6 text-center text-sm text-text-muted">
              {t.attendancePage.futureDateUnavailable}
            </div>
          ) : (
            <div className="space-y-2.5">
              {dateSummary.rows.map((row) => (
                <article
                  key={row.teacherId}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4 shadow-sm"
                >
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-bold text-text-primary">
                      {row.teacherName} {t.common.hazratSuffix}
                    </h3>
                    <p className="mt-1 flex items-center gap-1.5 text-xs text-text-muted">
                      <CalendarDays size={13} />
                      <span>
                        {row.batchName} ·{" "}
                        {new Date(
                          `${selectedDate}T00:00:00`,
                        ).toLocaleDateString(locale, {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </span>
                    </p>
                  </div>

                  {row.status === "PRESENT" ? (
                    <span className="shrink-0 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-700">
                      {t.common.present}
                    </span>
                  ) : row.status === "ABSENT" ? (
                    <span className="shrink-0 rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-700">
                      {t.common.absent}
                    </span>
                  ) : row.status === "H" ? (
                    <span className="shrink-0 rounded-full bg-gray-100 px-3 py-1 text-xs font-bold text-gray-600">
                      {t.common.holiday}
                    </span>
                  ) : (
                    <span className="shrink-0 rounded-full bg-surface-muted px-3 py-1 text-xs font-semibold text-text-muted">
                      {t.common.noRecord}
                    </span>
                  )}
                </article>
              ))}
            </div>
          )}
        </LoadingReveal>
      ) : (
        <LoadingReveal className="space-y-4">
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            <div className="rounded-2xl border border-border bg-surface p-3.5 shadow-sm">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">
                {t.attendancePage.teachersMetric}
              </p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-text-primary">
                {monthlyTotals.totalTeachers}
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/70 p-3.5 shadow-sm">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-primary-dark">
                {t.attendancePage.presentMetric}
              </p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-primary">
                {monthlyTotals.present}
              </p>
            </div>

            <div className="rounded-2xl border border-rose-200/80 bg-rose-50/70 p-3.5 shadow-sm">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-rose-700">
                {t.attendancePage.absentMetric}
              </p>
              <p className="mt-1.5 text-2xl font-bold tabular-nums text-rose-600">
                {monthlyTotals.absent}
              </p>
            </div>
          </div>

          {teachers.map((teacher) => {
            const recordedDays = teacher.attendance.filter(
              (item) => item.attendanceDate <= today,
            );
            const present = recordedDays.filter(
              (item) => item.status === "PRESENT",
            ).length;
            const absent = recordedDays.filter(
              (item) => item.status === "ABSENT",
            ).length;

            return (
              <article
                key={teacher.teacherId}
                className="overflow-hidden rounded-xl border border-border bg-surface p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold">
                      {teacher.teacherName} {t.common.hazratSuffix}
                    </h3>
                    <p className="mt-1 text-xs text-text-muted">
                      {teacher.batchName}
                    </p>
                  </div>

                  <div className="flex gap-3 text-xs">
                    <span className="font-semibold text-green-700">
                      {t.common.present}: {present}
                    </span>
                    <span className="font-semibold text-red-600">
                      {t.common.absent}: {absent}
                    </span>
                  </div>
                </div>

                {teacher.attendance.length === 0 ? (
                  <p className="mt-4 rounded-lg bg-surface-muted p-4 text-center text-xs text-text-muted">
                    {t.attendancePage.noMonthlyTeacherRecords}
                  </p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-max border-collapse text-center">
                      <thead>
                        <tr>
                          <th className="sticky start-0 z-10 border-b border-border bg-surface px-3 py-3 text-start text-xs">
                            {t.attendancePage.dateCol}
                          </th>

                          {teacher.attendance.map((item) => {
                            const date = new Date(
                              `${item.attendanceDate}T00:00:00`,
                            );

                            return (
                              <th
                                key={item.attendanceDate}
                                className="min-w-[55px] border-b border-border px-2 py-3"
                              >
                                <div className="text-xs">{date.getDate()}</div>
                                <div className="mt-1 text-[10px] font-normal text-text-muted">
                                  {date.toLocaleDateString(locale, {
                                    weekday: "short",
                                  })}
                                </div>
                              </th>
                            );
                          })}
                        </tr>
                      </thead>

                      <tbody>
                        <tr>
                          <td className="sticky start-0 z-10 border-b border-border bg-surface px-3 py-4 text-start text-xs font-semibold">
                            {teacher.teacherName}
                          </td>

                          {teacher.attendance.map((item) => {
                            const isFuture = item.attendanceDate > today;

                            return (
                              <td
                                key={item.attendanceDate}
                                className="border-b border-border px-2 py-4"
                              >
                                {isFuture ? (
                                  <span className="text-xs text-text-muted">
                                    —
                                  </span>
                                ) : (
                                  <span
                                    className={`inline-flex min-w-[32px] justify-center rounded-md px-2 py-1 text-[10px] font-bold ${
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
                  </div>
                )}
              </article>
            );
          })}
        </LoadingReveal>
      )}
    </section>
  );
}
