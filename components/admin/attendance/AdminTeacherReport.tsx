"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api/api-client";
import { ListSkeleton, LoadingReveal } from "@/components/ui/Skeleton";
import { useLanguage } from "@/providers/LanguageProvider";

interface TeacherAttendanceRecord {
  id: number;
  teacherId: number;
  teacherName: string;
  batchId: number;
  attendanceDate: string;
  status: "PRESENT" | "ABSENT";
  markedAt: string;
}

interface AdminTeacherReportProps {
  batchId: number;
}

function getCurrentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function formatDate(dateStr: string, locale: string): string {
  return new Date(`${dateStr}T00:00:00`).toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    weekday: "short",
  });
}

export default function AdminTeacherReport({ batchId }: AdminTeacherReportProps) {
  const { language, t } = useLanguage();
  const locale = language === "ur" ? "ur-PK" : "en-IN";
  const [month, setMonth] = useState(getCurrentMonth());
  const [records, setRecords] = useState<TeacherAttendanceRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!batchId || !month) return;

    let active = true;
    const [year, monthNum] = month.split("-");

    async function fetchReport() {
      setLoading(true);
      setError("");
      try {
        const response = await apiRequest<TeacherAttendanceRecord[]>(
          `/api/teacher-attendance/admin/batch/${batchId}/monthly?year=${year}&month=${Number(monthNum)}`,
        );
        if (!active) return;
        setRecords(response);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load teacher attendance.");
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchReport();
    return () => { active = false; };
  }, [batchId, month]);

  const presentDays = records.filter((r) => r.status === "PRESENT").length;
  const absentDays = records.filter((r) => r.status === "ABSENT").length;

  const teacherName = records[0]?.teacherName;

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold">
          {t.attendancePage.teacherReportTitle}
        </h2>
        <p className="mt-1 text-sm text-text-muted">
          {t.attendancePage.teacherReportSubtitle}
        </p>
      </div>

      <div>
        <label className="mb-2 block text-sm font-medium">
          {t.attendancePage.selectMonth}
        </label>
        <input
          type="month"
          value={month}
          max={getCurrentMonth()}
          onChange={(e) => setMonth(e.target.value)}
          className="w-full rounded-xl border border-border bg-surface px-3 py-3 text-sm sm:w-64"
        />
      </div>

      {!loading && records.length > 0 && (
        <div className="grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-border bg-surface p-4">
            <p className="text-xs font-medium text-text-muted">
              {language === "ur" ? "استاد" : "Teacher"}
            </p>
            <p className="mt-1 text-sm font-bold text-text-primary truncate">
              {teacherName ?? "—"}
            </p>
          </div>
          <div className="rounded-xl border border-green-100 bg-surface p-4">
            <p className="text-xs font-medium text-text-muted">{t.attendancePage.presentMetric}</p>
            <p className="mt-1 text-2xl font-bold text-primary">{presentDays}</p>
          </div>
          <div className="rounded-xl border border-red-100 bg-surface p-4">
            <p className="text-xs font-medium text-text-muted">{t.attendancePage.absentMetric}</p>
            <p className="mt-1 text-2xl font-bold text-red-600">{absentDays}</p>
          </div>
        </div>
      )}

      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {loading ? (
        <ListSkeleton count={5} variant="compact" label={t.common.loading} />
      ) : records.length === 0 && !error ? (
        <div className="rounded-xl border border-border bg-surface p-6 text-center text-sm text-text-muted">
          {t.attendancePage.noMonthlyTeacherRecords}
        </div>
      ) : (
        <LoadingReveal>
          <div className="overflow-hidden rounded-xl border border-border bg-surface">
            <div className="grid grid-cols-3 gap-2 bg-surface-muted px-4 py-3 text-xs font-bold uppercase tracking-wide text-text-muted">
              <div>{t.attendancePage.dateCol}</div>
              <div>{language === "ur" ? "استاد" : "Teacher"}</div>
              <div className="text-right">{t.attendancePage.statusCol}</div>
            </div>

            {records.map((record) => (
              <div
                key={record.id}
                className="grid grid-cols-3 gap-2 items-center border-t border-border px-4 py-3"
              >
                <div>
                  <p className="text-xs font-semibold">
                    {formatDate(record.attendanceDate, locale)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-text-secondary truncate">
                    {record.teacherName}
                  </p>
                </div>
                <div className="text-right">
                  {record.status === "PRESENT" ? (
                    <span className="inline-flex rounded-full bg-green-100 px-2.5 py-1 text-[10px] font-bold text-green-800">
                      {t.common.present}
                    </span>
                  ) : (
                    <span className="inline-flex rounded-full bg-red-100 px-2.5 py-1 text-[10px] font-bold text-red-700">
                      {t.common.absent}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          <p className="mt-2 text-xs text-text-muted">
            {records.length} {language === "ur" ? "ریکارڈز ملے" : "records found"}
          </p>
        </LoadingReveal>
      )}
    </section>
  );
}
