"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { UserCheck, Users, UserX, Pencil, Calendar } from "lucide-react";
import { ApiError, apiRequest } from "@/lib/api/api-client";
import {
  ListSkeleton,
  LoadingReveal,
  TableSkeleton,
} from "@/components/ui/Skeleton";
import { useLanguage } from "@/providers/LanguageProvider";
import { useToast } from "@/providers/ToastProvider";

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

interface Student {
  id: number;
  name: string;
  gender: Gender;
  status: AttendanceStatus;
  uniformIssues: string[];
  alreadyMarked: boolean;
  originalStatus: AttendanceStatus;
  originalUniformIssues: string[];
}

interface ViewAttendanceProps {
  batchId: number;
}

const uniformOptions: Record<Gender, string[]> = {
  BOY: ["KURTA", "PAJAMA", "IMAMA", "ID_CARD"],
  GIRL: ["SCARF", "SHALWAR", "KAMIZ", "ID_CARD"],
};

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

    return {
      from: getLocalDate(start),
      to: getLocalDate(end),
    };
  }

  if (filter === "MONTH") {
    const month = selectedMonth ?? getLocalDate(today).slice(0, 7);
    const [year, monthNumber] = month.split("-").map(Number);

    const start = new Date(year, monthNumber - 1, 1);
    const end = new Date(year, monthNumber, 0);

    return {
      from: getLocalDate(start),
      to: getLocalDate(end),
    };
  }

  return {
    from: getLocalDate(today),
    to: getLocalDate(today),
  };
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

export default function ViewAttendance({ batchId }: ViewAttendanceProps) {
  const { language, t } = useLanguage();
  const { showToast } = useToast();
  const locale = language === "ur" ? "ur-PK" : "en-IN";
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [totalBatchStudents, setTotalBatchStudents] = useState<number>(0);
  const [filter, setFilter] = useState<DateFilter>("TODAY");
  const [fromDate, setFromDate] = useState(() => getDateRange("TODAY").from);
  const [toDate, setToDate] = useState(() => getDateRange("TODAY").to);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | AttendanceStatus>(
    "ALL",
  );
  const [selectedMonth, setSelectedMonth] = useState(
    getLocalDate().slice(0, 7),
  );
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [editingDate, setEditingDate] = useState<string | null>(null);
  const [editStudents, setEditStudents] = useState<Student[]>([]);
  const [selectedEditStudent, setSelectedEditStudent] = useState<Student | null>(null);
  const [selectedEditIssues, setSelectedEditIssues] = useState<string[]>([]);
  const requestIdRef = useRef(0);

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

      const activeStudentCount = batchStudents.filter(
        (student) => student.isActive,
      ).length;
      setTotalBatchStudents(activeStudentCount);

      const attendanceRecords = responses.flat().map((item) => ({
        id: item.id,
        studentId: item.studentId,
        studentName: item.studentName,
        gender: item.gender,
        date: item.attendanceDate,
        status: item.status,
        uniformIssues: item.uniformIssues ?? [],
        markedVia: item.markedVia,
      }));

      setRecords(attendanceRecords);
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setError(getErrorMessage(err));
      setRecords([]);
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [batchId, fromDate, toDate]);

  useEffect(() => {
    void loadAttendance();
  }, [loadAttendance]);

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const matchesSearch = record.studentName
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "ALL" || record.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [records, search, statusFilter]);

  const dates = useMemo(
    () => getDatesBetween(fromDate, toDate),
    [fromDate, toDate],
  );

  const matrixRows = useMemo(() => {
    const students = new Map<
      number,
      {
        studentId: number;
        studentName: string;
        attendance: Map<string, AttendanceStatus>;
      }
    >();

    records.forEach((record) => {
      if (!students.has(record.studentId)) {
        students.set(record.studentId, {
          studentId: record.studentId,
          studentName: record.studentName,
          attendance: new Map(),
        });
      }

      students
        .get(record.studentId)!
        .attendance.set(record.date, record.status);
    });

    return Array.from(students.values())
      .filter((student) => {
        const matchesSearch = student.studentName
          .toLowerCase()
          .includes(search.toLowerCase());

        const matchesStatus =
          statusFilter === "ALL" ||
          Array.from(student.attendance.values()).includes(statusFilter);

        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => a.studentName.localeCompare(b.studentName));
  }, [records, search, statusFilter]);

  const totalPresent = records.filter(
    (record) => record.status === "PRESENT",
  ).length;

  const totalAbsent = records.filter(
    (record) => record.status === "ABSENT",
  ).length;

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

  // Edit attendance functions
  async function startEditForDate(date: string) {
    if (isSunday(date)) return;
    
    try {
      setLoading(true);
      setError(null);
      
      const [studentData, attendanceData] = await Promise.all([
        apiRequest<StudentResponse[]>(`/api/students/batch/${batchId}`),
        apiRequest<AttendanceResponse[]>(`/api/attendance?batchId=${batchId}&date=${date}`),
      ]);
      
      const attendanceMap = new Map(
        attendanceData.map((record) => [record.studentId, record]),
      );
      
      const mappedStudents: Student[] = studentData
        .filter((student) => student.isActive)
        .map((student) => {
          const attendance = attendanceMap.get(student.id);
          return {
            id: student.id,
            name: student.fullName,
            gender: student.gender,
            status: attendance?.status ?? "ABSENT",
            uniformIssues: attendance?.uniformIssues ?? [],
            alreadyMarked: Boolean(attendance),
            originalStatus: attendance?.status ?? "ABSENT",
            originalUniformIssues: attendance?.uniformIssues ?? [],
          };
        });
      
      setEditStudents(mappedStudents);
      setEditingDate(date);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }
  
  function cancelEdit() {
    setEditingDate(null);
    setEditStudents([]);
    setSelectedEditStudent(null);
    setSelectedEditIssues([]);
  }
  
  function updateEditStudentStatus(id: number, status: AttendanceStatus) {
    setEditStudents((current) =>
      current.map((student) =>
        student.id === id
          ? {
              ...student,
              status,
              uniformIssues: status === "ABSENT" ? [] : student.uniformIssues,
            }
          : student,
      ),
    );
  }
  
  function openEditUniformPopup(student: Student) {
    setSelectedEditStudent(student);
    setSelectedEditIssues(student.uniformIssues);
  }
  
  function toggleEditUniformItem(item: string) {
    setSelectedEditIssues((current) =>
      current.includes(item)
        ? current.filter((issue) => issue !== item)
        : [...current, item],
    );
  }
  
  function saveEditUniformIssues() {
    if (!selectedEditStudent) return;
    
    setEditStudents((current) =>
      current.map((student) =>
        student.id === selectedEditStudent.id
          ? {
              ...student,
              status: "PRESENT",
              uniformIssues: selectedEditIssues,
            }
          : student,
      ),
    );
    
    setSelectedEditStudent(null);
    setSelectedEditIssues([]);
  }
  
  async function saveEditedAttendance() {
    if (!editingDate) return;
    
    const hasChanges = editStudents.some(
      (student) =>
        student.status !== student.originalStatus ||
        JSON.stringify(student.uniformIssues.sort()) !==
          JSON.stringify(student.originalUniformIssues.sort()),
    );
    
    if (!hasChanges) {
      cancelEdit();
      return;
    }
    
    try {
      setSubmitting(true);
      setError("");
      setSuccess("");
      
      const studentsToUpdate = editStudents.map((student) => ({
        studentId: student.id,
        status: student.status,
        uniformIssues: student.status === "PRESENT" ? student.uniformIssues : [],
      }));
      
      await apiRequest<AttendanceResponse[]>("/api/attendance", {
        method: "PUT",
        body: JSON.stringify({
          batchId,
          attendanceDate: editingDate,
          students: studentsToUpdate,
        }),
      });
      
      setSuccess(t.attendancePage.changesSavedSuccess);
      setEditingDate(null);
      setEditStudents([]);
      
      showToast({
        variant: "success",
        title: t.attendancePage.changesSavedSuccess,
        description: `${t.attendancePage.editAttendanceTitle}: ${formatDate(editingDate, locale)}`,
      });
      
      // Reload attendance records
      loadAttendance();
    } catch (err) {
      const message = getErrorMessage(err);
      setError(message);
      
      showToast({
        variant: "error",
        title: t.attendancePage.editAttendanceFailed,
        description: message,
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-text">
          {t.attendancePage.recordsTitle}
        </h2>
        <p className="mt-1 text-sm text-text-muted">
          {t.common.batch} {batchId}
        </p>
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
            className={`rounded-lg px-2 py-3 text-xs font-medium transition sm:text-sm ${
              filter === value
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
            <input
              type="date"
              value={fromDate}
              max={toDate || getLocalDate()}
              onChange={(event) => setFromDate(event.target.value)}
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-text-muted">
              {t.attendancePage.to}
            </label>
            <input
              type="date"
              value={toDate}
              min={fromDate}
              max={getLocalDate()}
              onChange={(event) => setToDate(event.target.value)}
              className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
            />
          </div>
        </div>
      )}

      {/* Today's Attendance Summary */}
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

      {/* Search and status filter */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          type="text"
          placeholder={t.attendancePage.searchStudentPlaceholder}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm"
        />

        <select
          value={statusFilter}
          onChange={(event) =>
            setStatusFilter(event.target.value as "ALL" | AttendanceStatus)
          }
          className="rounded-lg border border-border bg-surface px-3 py-2 text-sm"
        >
          <option value="ALL">{t.attendancePage.allStatus}</option>
          <option value="PRESENT">{t.common.present}</option>
          <option value="ABSENT">{t.common.absent}</option>
        </select>
      </div>

      {/* Attendance Records */}
      {loading ? (
        filter === "TODAY" ? (
          <ListSkeleton
            count={4}
            variant="compact"
            label={t.common.loading}
          />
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
        filteredRecords.length === 0 ? (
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
                  <p className="font-medium text-text">{record.studentName}</p>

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

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => startEditForDate(record.date)}
                    disabled={isSunday(record.date)}
                    className="rounded-lg border border-border bg-surface-muted px-3 py-1.5 text-xs font-medium text-text-muted hover:bg-surface-muted/80 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Pencil size={12} className="mr-1 inline" />
                    {t.common.edit}
                  </button>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                      record.status === "PRESENT"
                        ? "bg-green-100 text-green-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {record.status === "PRESENT"
                      ? t.common.present
                      : t.common.absent}
                  </span>
                </div>
              </div>
            ))}
          </LoadingReveal>
        )
      ) : matrixRows.length === 0 ? (
        <div className="rounded-xl border border-border bg-surface p-6 text-center text-sm text-text-muted">
          {t.attendancePage.noAttendanceRecords}
        </div>
      ) : (
        <LoadingReveal>
          <div className="overflow-hidden rounded-xl border border-border bg-surface">
            <div className="border-b border-border px-4 py-3">
              <h3 className="text-sm font-semibold">
                {t.attendancePage.attendanceOverview}
              </h3>
              <p className="mt-1 text-xs text-text-muted">
                {formatDate(fromDate, locale)} – {formatDate(toDate, locale)}
              </p>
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
                    <th className="border-b border-border px-2 py-3 text-center text-xs font-semibold">
                      {t.common.edit}
                    </th>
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
                      <td className="border-b border-border px-2 py-3 text-center">
                        {dates.some(d => student.attendance.has(d) && !isSunday(d)) && (
                          <button
                            onClick={() => startEditForDate(dates.find(d => student.attendance.has(d))!)}
                            className="rounded-lg border border-border bg-surface-muted px-2 py-1 text-xs font-medium text-text-muted hover:bg-surface-muted/80"
                          >
                            <Pencil size={12} className="inline" />
                          </button>
                        )}
                      </td>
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

      {/* Edit Attendance Mode */}
      {editingDate && (
        <LoadingReveal>
          <div className="space-y-4 rounded-2xl border border-primary bg-surface p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Pencil size={18} className="text-primary" />
                <h3 className="text-lg font-semibold text-text">
                  {t.attendancePage.editAttendanceTitle}
                </h3>
              </div>
              <div className="flex items-center gap-2 text-sm text-text-muted">
                <Calendar size={16} />
                {formatDate(editingDate, locale)}
              </div>
            </div>

            {error && (
              <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">
                {error}
              </p>
            )}

            {success && (
              <p className="rounded-xl bg-green-50 p-3 text-sm text-green-700">
                {success}
              </p>
            )}

            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full min-w-[390px] text-start">
                <thead className="bg-[#F0FAF5]">
                  <tr className="text-xs font-bold">
                    <th className="sticky start-0 z-10 w-[145px] min-w-[145px] border-e border-border bg-[#F0FAF5] px-3 py-3">
                      {t.attendancePage.colName}
                    </th>
                    <th className="w-[72px] min-w-[72px] px-2 py-3 text-center text-primary">
                      {t.attendancePage.colPresent}
                    </th>
                    <th className="w-[72px] min-w-[72px] px-2 py-3 text-center text-rose-600">
                      {t.attendancePage.colAbsent}
                    </th>
                    <th className="min-w-[100px] px-2 py-3 text-center text-amber-700">
                      {t.attendancePage.colUniformIssue}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {editStudents.map((student) => (
                    <tr key={student.id} className="border-t border-border">
                      <td className="sticky start-0 z-10 w-[145px] min-w-[145px] border-e border-border bg-surface px-3 py-3">
                        <p className="text-sm font-bold">{student.name}</p>
                        {student.uniformIssues.length > 0 && (
                          <p className="mt-1 text-[10px] font-semibold text-amber-700">
                            {t.attendancePage.missingPrefix}{" "}
                            {student.uniformIssues.join(", ")}
                          </p>
                        )}
                      </td>
                      <td className="px-2 py-3 text-center">
                        <button
                          onClick={() => updateEditStudentStatus(student.id, "PRESENT")}
                          className={`size-9 rounded-xl border-2 text-lg font-bold ${
                            student.status === "PRESENT"
                              ? "border-primary bg-primary text-white"
                              : "border-slate-200 bg-white"
                          }`}
                        >
                          {student.status === "PRESENT" ? "✓" : ""}
                        </button>
                      </td>
                      <td className="px-2 py-3 text-center">
                        <button
                          onClick={() => updateEditStudentStatus(student.id, "ABSENT")}
                          className={`size-9 rounded-xl border-2 text-lg font-bold ${
                            student.status === "ABSENT"
                              ? "border-rose-600 bg-rose-600 text-white"
                              : "border-slate-200 bg-white"
                          }`}
                        >
                          {student.status === "ABSENT" ? "×" : ""}
                        </button>
                      </td>
                      <td className="px-2 py-3 text-center">
                        <button
                          disabled={student.status === "ABSENT"}
                          onClick={() => openEditUniformPopup(student)}
                          className={`size-9 rounded-xl border-2 text-lg ${
                            student.uniformIssues.length > 0
                              ? "border-amber-500 bg-amber-500 text-white"
                              : "border-slate-200 bg-white"
                          } disabled:cursor-not-allowed disabled:opacity-50`}
                        >
                          {student.uniformIssues.length > 0 ? "✓" : "+"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex gap-2">
              <button
                onClick={cancelEdit}
                disabled={submitting}
                className="flex-1 rounded-xl border border-border bg-surface px-4 py-3 text-base font-semibold text-text-muted disabled:opacity-50"
              >
                {t.attendancePage.cancelEdit}
              </button>
              <button
                onClick={saveEditedAttendance}
                disabled={submitting}
                className="flex-1 rounded-xl bg-primary px-4 py-3 text-base font-bold text-white disabled:opacity-50"
              >
                {submitting
                  ? t.attendancePage.savingChanges
                  : t.attendancePage.saveChanges}
              </button>
            </div>
          </div>

          {/* Edit Uniform Modal */}
          {selectedEditStudent && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
              <div className="w-full max-w-md rounded-2xl bg-surface p-5 shadow-xl">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-lg font-bold">
                      {t.attendancePage.uniformModalTitle}
                    </h2>
                    <p className="mt-1 text-sm text-text-secondary">
                      {selectedEditStudent.name}
                    </p>
                  </div>
                  <button
                    onClick={() => setSelectedEditStudent(null)}
                    className="text-xl text-text-muted"
                  >
                    ×
                  </button>
                </div>
                <p className="mb-3 mt-5 text-sm font-semibold">
                  {t.attendancePage.selectMissingUniform}
                </p>
                <div className="space-y-3">
                  {uniformOptions[selectedEditStudent.gender].map((item) => (
                    <label
                      key={item}
                      className="flex cursor-pointer items-center gap-3 rounded-xl border border-border p-3"
                    >
                      <input
                        type="checkbox"
                        checked={selectedEditIssues.includes(item)}
                        onChange={() => toggleEditUniformItem(item)}
                        className="size-4 accent-[#0F5A3E]"
                      />
                      <span className="text-sm font-medium">
                        {item.replace("_", " ")}
                      </span>
                    </label>
                  ))}
                </div>
                <div className="mt-6 flex gap-3">
                  <button
                    onClick={() => {
                      setSelectedEditStudent(null);
                      setSelectedEditIssues([]);
                    }}
                    className="flex-1 rounded-xl border border-border py-3 text-sm font-semibold"
                  >
                    {t.common.cancel}
                  </button>
                  <button
                    onClick={saveEditUniformIssues}
                    className="flex-1 rounded-xl bg-primary py-3 text-sm font-semibold text-white"
                  >
                    {t.common.save}
                  </button>
                </div>
              </div>
            </div>
          )}
        </LoadingReveal>
      )}
    </section>
  );
}
