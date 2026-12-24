"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { UserCheck, Users, UserX, Pencil } from "lucide-react";
import { ApiError, apiRequest } from "@/lib/api/api-client";
import AttendanceDatePicker, {
  SUNDAY_HOLIDAY_MESSAGE,
} from "@/components/ui/AttendanceDatePicker";
import {
  ListSkeleton,
  LoadingReveal,
  TableSkeleton,
} from "@/components/ui/Skeleton";
import { useLanguage } from "@/providers/LanguageProvider";
import { useToast } from "@/providers/ToastProvider";
import EditAttendanceModal, {
  type EditStudent,
} from "@/components/teacher/attendance/EditAttendanceModal";
//
type AttendanceStatus = "PRESENT" | "ABSENT";
type Gender = "BOY" | "GIRL";

interface StudentResponse {
  id: number;
  fullName: string;
  gender: Gender;
  isActive: boolean;
}

interface AttendanceResponse {
  id: number;
  studentId: number;
  studentName: string;
  gender: Gender;
  batchId: number;
  attendanceDate: string;
  status: AttendanceStatus;
  uniformIssues: string[];
  markedVia: string;
  markedAt: string;
}

interface AttendanceRecord {
  id: number;
  studentId: number;
  studentName: string;
  gender: Gender;
  date: string;
  status: AttendanceStatus;
  uniformIssues: string[];
  markedVia: string;
}

interface ViewAttendanceProps {
  batchId: number;
  batchName?: string;
}

interface BatchDetailsResponse {
  id: number;
  batchName: string;
}

type DateFilter = "TODAY" | "WEEK" | "MONTH" | "CUSTOM";

function getLocalDate(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isSunday(date: string): boolean {
  return new Date(`${date}T00:00:00`).getDay() === 0;
}

function getDateRange(filter: DateFilter, selectedMonth?: string) {
  const today = new Date();

  if (filter === "TODAY") {
    const date = getLocalDate(today);
    return { from: date, to: date };
  }

  if (filter === "WEEK") {
    const start = new Date(today);
    const day = start.getDay();
    const difference = day === 0 ? 6 : day - 1;
    start.setDate(start.getDate() - difference);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);
    return { from: getLocalDate(start), to: getLocalDate(end) };
  }

  if (filter === "MONTH") {
    const month = selectedMonth ?? getLocalDate(today).slice(0, 7);
    const [year, monthNumber] = month.split("-").map(Number);
    const start = new Date(year, monthNumber - 1, 1);
    const end = new Date(year, monthNumber, 0);
    return { from: getLocalDate(start), to: getLocalDate(end) };
  }

  return { from: getLocalDate(today), to: getLocalDate(today) };
}

function getDatesBetween(from: string, to: string): string[] {
  const dates: string[] = [];
  const current = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T00:00:00`);
  while (current <= end) {
    dates.push(getLocalDate(current));
    current.setDate(current.getDate() + 1);
  }
  return dates;
}

function formatDate(date: string, locale: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString(locale, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    const data = error.data as { message?: string } | null;
    return data?.message || error.message;
  }
  return error instanceof Error
    ? error.message
    : "Failed to load attendance records.";
}

export default function ViewAttendance({
  batchId,
  batchName,
}: ViewAttendanceProps) {
  const { language, t } = useLanguage();
  const { showToast } = useToast();
  const locale = language === "ur" ? "ur-PK" : "en-IN";

  const [fetchedBatchName, setFetchedBatchName] = useState<string>("");

  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [totalBatchStudents, setTotalBatchStudents] = useState<number>(0);
  const [filter, setFilter] = useState<DateFilter>("TODAY");
  const [fromDate, setFromDate] = useState(() => getDateRange("TODAY").from);
  const [toDate, setToDate] = useState(() => getDateRange("TODAY").to);
  const [search, setSearch] = useState("");
  const [selectedMonth, setSelectedMonth] = useState(
    getLocalDate().slice(0, 7),
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  // Edit modal state
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editDate, setEditDate] = useState<string>(getLocalDate());
  const [editStudents, setEditStudents] = useState<EditStudent[]>([]);
  const [loadingEdit, setLoadingEdit] = useState(false);

  const loadAttendance = useCallback(async () => {
    const requestId = ++requestIdRef.current;

    if (!batchId || !fromDate || !toDate || fromDate > toDate) {
      setRecords([]);
      setLoading(false);
      return;
    }

    const dates = getDatesBetween(fromDate, toDate);

    if (dates.length > 31) {
      setRecords([]);
      setError("Please select a date range of 31 days or less.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const [responses, batchStudents] = await Promise.all([
        Promise.all(
          dates.map((date) =>
            apiRequest<AttendanceResponse[]>(
              `/api/attendance?batchId=${batchId}&date=${date}`,
            ),
          ),
        ),
        apiRequest<StudentResponse[]>(`/api/students/batch/${batchId}`),
      ]);

      if (requestId !== requestIdRef.current) return;

      setTotalBatchStudents(batchStudents.filter((s) => s.isActive).length);

      setRecords(
        responses.flat().map((item) => ({
          id: item.id,
          studentId: item.studentId,
          studentName: item.studentName,
          gender: item.gender,
          date: item.attendanceDate,
          status: item.status,
          uniformIssues: item.uniformIssues ?? [],
          markedVia: item.markedVia,
        })),
      );
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setError(getErrorMessage(err));
      setRecords([]);
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  }, [batchId, fromDate, toDate]);

  useEffect(() => {
    void loadAttendance();
  }, [loadAttendance]);

  useEffect(() => {
    if (batchName || !batchId) return;

    let active = true;

    async function fetchBatchName() {
      try {
        const batch = await apiRequest<BatchDetailsResponse>(
          `/api/batches/${batchId}`,
        );
        if (active && batch?.batchName) {
          setFetchedBatchName(batch.batchName);
        }
      } catch {
        // Keep silent if batch name cannot be fetched separately.
      }
    }

    void fetchBatchName();

    return () => {
      active = false;
    };
  }, [batchId, batchName]);

  const resolvedBatchName = batchName || fetchedBatchName;

  // Load students for a specific date and open the edit modal
  async function openEditModal(date: string) {
    if (isSunday(date)) {
      showToast({
        variant: "error",
        title: t.attendancePage.legendHoliday,
        description: SUNDAY_HOLIDAY_MESSAGE,
      });
      return;
    }

    try {
      setLoadingEdit(true);
      const [studentData, attendanceData] = await Promise.all([
        apiRequest<StudentResponse[]>(`/api/students/batch/${batchId}`),
        apiRequest<AttendanceResponse[]>(
          `/api/attendance?batchId=${batchId}&date=${date}`,
        ),
      ]);

      const attendanceMap = new Map(
        attendanceData.map((r) => [r.studentId, r]),
      );

      const mapped: EditStudent[] = studentData
        .filter((s) => s.isActive)
        .map((s) => {
          const att = attendanceMap.get(s.id);
          return {
            id: s.id,
            name: s.fullName,
            gender: s.gender,
            status: att?.status ?? null,
            uniformIssues: att?.uniformIssues ?? [],
            originalStatus: att?.status ?? null,
            originalUniformIssues: att?.uniformIssues ?? [],
            hasExistingRecord: Boolean(att),
          };
        });

      setEditDate(date);
      setEditStudents(mapped);
      setEditModalOpen(true);
    } catch (err) {
      showToast({
        variant: "error",
        title: t.attendancePage.editAttendanceFailed,
        description: getErrorMessage(err),
      });
    } finally {
      setLoadingEdit(false);
    }
  }

  const filteredRecords = useMemo(
    () =>
      records.filter((record) =>
        record.studentName.toLowerCase().includes(search.toLowerCase()),
      ),
    [records, search],
  );

  const dates = useMemo(
    () => getDatesBetween(fromDate, toDate),
    [fromDate, toDate],
  );

  const matrixRows = useMemo(() => {
    const studentMap = new Map<
      number,
      {
        studentId: number;
        studentName: string;
        attendance: Map<string, AttendanceStatus>;
      }
    >();

    records.forEach((record) => {
      if (!studentMap.has(record.studentId)) {
        studentMap.set(record.studentId, {
          studentId: record.studentId,
          studentName: record.studentName,
          attendance: new Map(),
        });
      }
      studentMap
        .get(record.studentId)!
        .attendance.set(record.date, record.status);
    });

    return Array.from(studentMap.values())
      .filter((student) =>
        student.studentName.toLowerCase().includes(search.toLowerCase()),
      )
      .sort((a, b) => a.studentName.localeCompare(b.studentName));
  }, [records, search]);

  const totalPresent = records.filter((r) => r.status === "PRESENT").length;
  const totalAbsent = records.filter((r) => r.status === "ABSENT").length;

  const todayIso = getLocalDate();

  // Any non-Sunday non-future date in range can be opened for marking/editing
  const hasEditableDates = dates.some((d) => !isSunday(d) && d <= todayIso);

  const handleFilterChange = (value: DateFilter) => {
    setFilter(value);
    if (value !== "CUSTOM") {
      const range = getDateRange(value, selectedMonth);
      setFromDate(range.from);
      setToDate(range.to);
    }
  };

  const handleMonthChange = (value: string) => {
    setSelectedMonth(value);
    setFilter("MONTH");
    const range = getDateRange("MONTH", value);
    setFromDate(range.from);
    setToDate(range.to);
  };

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-text">
          {t.attendancePage.recordsTitle}
        </h2>
        {resolvedBatchName && (
          <p className="mt-1 text-sm text-text-muted">{resolvedBatchName}</p>
        )}
      </div>

      {/* Month Picker */}
      <div>
        <label className="mb-2 block text-sm font-medium text-text">
          {t.attendancePage.selectMonth}
        </label>
        <input
          type="month"
          value={selectedMonth}
          max={getLocalDate().slice(0, 7)}
          onChange={(event) => handleMonthChange(event.target.value)}
          className="w-full rounded-xl border border-border bg-surface px-3 py-3 text-sm sm:w-64"
        />
      </div>

      {/* Date Filters */}
      <div className="grid grid-cols-4 gap-2">
        {(
          [
            ["TODAY", t.attendancePage.filterToday],
            ["WEEK", t.attendancePage.filterWeek],
            ["MONTH", t.attendancePage.filterMonth],
            ["CUSTOM", t.attendancePage.filterCustom],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            onClick={() => handleFilterChange(value)}
            className={`rounded-lg px-2 py-3 text-xs font-medium transition sm:text-sm ${filter === value
              ? "bg-primary text-white shadow-sm"
              : "bg-surface-muted text-text-muted"
              }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Custom date range */}
      {filter === "CUSTOM" && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm text-text-muted">
              {t.attendancePage.from}
            </label>
            <AttendanceDatePicker
              value={fromDate}
              maxDate={toDate || todayIso}
              locale={locale}
              ariaLabel={t.attendancePage.from}
              onChange={(newDate) => setFromDate(newDate)}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm text-text-muted">
              {t.attendancePage.to}
            </label>
            <AttendanceDatePicker
              value={toDate}
              minDate={fromDate}
              maxDate={todayIso}
              locale={locale}
              ariaLabel={t.attendancePage.to}
              onChange={(newDate) => setToDate(newDate)}
            />
          </div>
        </div>
      )}

      {/* TODAY: summary stats */}
      {filter === "TODAY" && (
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          <div className="rounded-2xl border border-border bg-surface p-3.5 shadow-sm sm:p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-text-muted sm:text-xs">
                {t.attendancePage.totalStudentsMetric}
              </p>
              <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary sm:flex">
                <Users size={16} />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-text-primary sm:text-3xl">
              {totalBatchStudents}
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-200/80 bg-emerald-50/70 p-3.5 shadow-sm sm:p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-primary-dark sm:text-xs">
                {t.attendancePage.presentMetric}
              </p>
              <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary sm:flex">
                <UserCheck size={16} />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-primary sm:text-3xl">
              {totalPresent}
            </p>
          </div>

          <div className="rounded-2xl border border-rose-200/80 bg-rose-50/70 p-3.5 shadow-sm sm:p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-rose-700 sm:text-xs">
                {t.attendancePage.absentMetric}
              </p>
              <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600 sm:flex">
                <UserX size={16} />
              </span>
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-rose-600 sm:text-3xl">
              {totalAbsent}
            </p>
          </div>
        </div>
      )}

      {/* Search — full width, no status dropdown */}
      <input
        type="text"
        placeholder={t.attendancePage.searchStudentPlaceholder}
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
      />

      {/* Attendance Records */}
      {loading ? (
        filter === "TODAY" ? (
          <ListSkeleton count={4} variant="compact" label={t.common.loading} />
        ) : (
          <TableSkeleton
            rows={5}
            columns={5}
            hasSearch={false}
            label={t.common.loading}
          />
        )
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
          <button
            onClick={() => void loadAttendance()}
            className="ms-2 font-semibold underline"
          >
            {t.common.retry}
          </button>
        </div>
      ) : filter === "TODAY" ? (
        <>
          {/* TODAY: Edit / Mark button available on non-Sunday even if no records yet */}
          {!isSunday(fromDate) ? (
            <button
              type="button"
              onClick={() => void openEditModal(fromDate)}
              disabled={loadingEdit}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-primary/40 bg-primary-light/60 px-4 py-2.5 text-sm font-semibold text-primary transition hover:bg-primary-light disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loadingEdit ? (
                <span className="size-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              ) : (
                <Pencil size={15} />
              )}
              {filteredRecords.length > 0
                ? t.attendancePage.editAttendance
                : "Mark / Edit Attendance"}
            </button>
          ) : (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-medium text-amber-800">
              {SUNDAY_HOLIDAY_MESSAGE}
            </div>
          )}

          {filteredRecords.length === 0 ? (
            <div className="rounded-xl border border-border bg-surface p-6 text-center text-sm text-text-muted">
              {t.attendancePage.noAttendanceRecords}
            </div>
          ) : (
            <LoadingReveal className="space-y-3">
              {filteredRecords.map((record) => (
                <div
                  key={record.id}
                  className="flex flex-col gap-3 rounded-xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="font-medium text-text">
                      {record.studentName}
                    </p>
                    <p className="mt-1 text-xs text-text-muted">
                      {formatDate(record.date, locale)}
                    </p>
                    {record.uniformIssues.length > 0 && (
                      <p className="mt-2 text-xs text-text-muted">
                        {t.attendancePage.uniformIssuesPrefix}{" "}
                        {record.uniformIssues.join(", ")}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-text-muted">
                      {t.attendancePage.markedVia} {record.markedVia}
                    </p>
                  </div>
                  <span
                    className={`w-fit rounded-full px-3 py-1 text-xs font-medium ${record.status === "PRESENT"
                      ? "bg-green-100 text-green-700"
                      : "bg-red-100 text-red-700"
                      }`}
                  >
                    {record.status === "PRESENT"
                      ? t.common.present
                      : t.common.absent}
                  </span>
                </div>
              ))}
            </LoadingReveal>
          )}
        </>
      ) : matrixRows.length === 0 ? (
        <div className="space-y-3">
          {hasEditableDates && (
            <button
              type="button"
              onClick={() => {
                const targetDate = [...dates]
                  .reverse()
                  .find((d) => !isSunday(d) && d <= todayIso);
                if (targetDate) void openEditModal(targetDate);
              }}
              disabled={loadingEdit}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-primary/40 bg-primary-light/60 px-4 py-2.5 text-sm font-semibold text-primary transition hover:bg-primary-light disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loadingEdit ? (
                <span className="size-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              ) : (
                <Pencil size={15} />
              )}
              Mark / Edit Attendance
            </button>
          )}
          <div className="rounded-xl border border-border bg-surface p-6 text-center text-sm text-text-muted">
            {t.attendancePage.noAttendanceRecords}
          </div>
        </div>
      ) : (
        <LoadingReveal>
          <div className="overflow-hidden rounded-xl border border-border bg-surface">
            {/* Card header: title + date range on left, Edit button on right */}
            <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
              <div>
                <h3 className="text-sm font-semibold">
                  {t.attendancePage.attendanceOverview}
                </h3>
                <p className="mt-0.5 text-xs text-text-muted">
                  {formatDate(fromDate, locale)} – {formatDate(toDate, locale)}
                </p>
              </div>

              {hasEditableDates && (
                <button
                  type="button"
                  onClick={() => {
                    const latestRecorded = [...dates]
                      .reverse()
                      .find(
                        (d) =>
                          !isSunday(d) &&
                          d <= todayIso &&
                          records.some((r) => r.date === d),
                      );
                    const latestValid =
                      latestRecorded ??
                      [...dates]
                        .reverse()
                        .find((d) => !isSunday(d) && d <= todayIso);
                    if (latestValid) void openEditModal(latestValid);
                  }}
                  disabled={loadingEdit}
                  className="flex shrink-0 items-center gap-1.5 rounded-lg border border-primary/40 bg-primary-light/60 px-3 py-2 text-xs font-semibold text-primary transition hover:bg-primary-light disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loadingEdit ? (
                    <span className="size-3.5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                  ) : (
                    <Pencil size={13} />
                  )}
                  {t.attendancePage.editAttendance}
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-max border-collapse text-sm">
                <thead>
                  <tr className="bg-surface-muted">
                    <th className="sticky start-0 z-10 min-w-[145px] border-b border-e border-border bg-surface-muted px-4 py-3 text-start font-semibold">
                      {t.attendancePage.studentNameCol}
                    </th>
                    {dates.map((date) => {
                      const currentDate = new Date(`${date}T00:00:00`);
                      return (
                        <th
                          key={date}
                          className="min-w-[55px] border-b border-border px-2 py-3 text-center"
                        >
                          <span className="block text-xs font-semibold text-text">
                            {currentDate.getDate()}
                          </span>
                          <span className="mt-1 block text-[11px] font-medium text-text-muted">
                            {currentDate.toLocaleDateString(locale, {
                              weekday: "short",
                            })}
                          </span>
                        </th>
                      );
                    })}
                  </tr>
                </thead>

                <tbody>
                  {matrixRows.map((student) => (
                    <tr
                      key={student.studentId}
                      className="hover:bg-surface-muted/50"
                    >
                      <td className="sticky start-0 z-10 border-b border-e border-border bg-surface px-4 py-3 text-start font-medium">
                        {student.studentName}
                      </td>
                      {dates.map((date) => {
                        const status = student.attendance.get(date);
                        return (
                          <td
                            key={date}
                            className="border-b border-border px-2 py-3 text-center"
                          >
                            {isSunday(date) ? (
                              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-gray-100 text-xs font-bold text-gray-600">
                                H
                              </span>
                            ) : status === "PRESENT" ? (
                              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-green-100 text-xs font-bold text-green-700">
                                P
                              </span>
                            ) : status === "ABSENT" ? (
                              <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-red-100 text-xs font-bold text-red-700">
                                A
                              </span>
                            ) : (
                              <span className="text-text-muted">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap gap-4 border-t border-border px-4 py-3 text-xs">
              <span className="font-medium text-green-700">
                ● P - {t.attendancePage.legendPresent}
              </span>
              <span className="font-medium text-red-700">
                ● A - {t.attendancePage.legendAbsent}
              </span>
              <span className="font-medium text-gray-600">
                ● H - {t.attendancePage.legendHoliday}
              </span>
              <span className="text-text-muted">
                — {t.attendancePage.legendNoRecord}
              </span>
            </div>
          </div>
        </LoadingReveal>
      )}

      {/* Edit Attendance Modal */}
      {editModalOpen && (
        <EditAttendanceModal
          batchId={batchId}
          date={editDate}
          students={editStudents}
          availableDates={dates}
          onClose={() => setEditModalOpen(false)}
          onSaved={() => {
            setEditModalOpen(false);
            void loadAttendance();
          }}
        />
      )}
    </section>
  );
}
