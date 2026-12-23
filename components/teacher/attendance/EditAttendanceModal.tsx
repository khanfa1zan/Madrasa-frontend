"use client";

import { useState, useEffect } from "react";
import { X, CalendarDays, Pencil, ChevronDown } from "lucide-react";
import { apiRequest, ApiError } from "@/lib/api/api-client";
import LoadingButton from "@/components/ui/LoadingButton";
import { useLanguage } from "@/providers/LanguageProvider";
import { useToast } from "@/providers/ToastProvider";
import { useScrollLock } from "@/hooks/useScrollLock";

type AttendanceStatus = "PRESENT" | "ABSENT";
type Gender = "BOY" | "GIRL";

export interface EditStudent {
  id: number;
  name: string;
  gender: Gender;
  status: AttendanceStatus;
  uniformIssues: string[];
  originalStatus: AttendanceStatus;
  originalUniformIssues: string[];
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

interface StudentResponse {
  id: number;
  fullName: string;
  gender: Gender;
  isActive: boolean;
}

interface EditAttendanceModalProps {
  batchId: number;
  date: string;
  students: EditStudent[];
  onClose: () => void;
  onSaved: () => void;
  availableDates?: string[]; // Optional: list of dates with attendance records
}

interface AttendanceDateOption {
  date: string;
  label: string;
}

const uniformOptions: Record<Gender, string[]> = {
  BOY: ["KURTA", "PAJAMA", "IMAMA", "ID_CARD"],
  GIRL: ["SCARF", "SHALWAR", "KAMIZ", "ID_CARD"],
};

function formatDisplayDate(date: string, locale: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    weekday: "long",
  });
}

export default function EditAttendanceModal({
  batchId,
  date: initialDate,
  students: initialStudents,
  onClose,
  onSaved,
  availableDates = [],
}: EditAttendanceModalProps) {
  const { language, t } = useLanguage();
  const { showToast } = useToast();
  const locale = language === "ur" ? "ur-PK" : "en-IN";

  // Date picker state
  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [loadingDateChange, setLoadingDateChange] = useState(false);
  const [showDateDropdown, setShowDateDropdown] = useState(false);
  const [dateOptions, setDateOptions] = useState<AttendanceDateOption[]>([]);

  // Attendance editing state
  const [students, setStudents] = useState<EditStudent[]>(initialStudents);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  // Uniform popup state
  const [selectedStudent, setSelectedStudent] = useState<EditStudent | null>(
    null,
  );
  const [selectedIssues, setSelectedIssues] = useState<string[]>([]);

  // Apply global scroll lock
  useScrollLock(true);

  // Load available attendance dates on mount
  useEffect(() => {
    if (!availableDates.length) return;

    const options: AttendanceDateOption[] = availableDates
      .sort()
      .reverse()
      .map((d) => ({
        date: d,
        label: formatDisplayDate(d, locale),
      }));

    setDateOptions(options);
  }, [availableDates, locale]);

  // Handle date selection
  async function handleDateChange(newDate: string) {
    if (newDate === selectedDate) {
      setShowDateDropdown(false);
      return;
    }

    try {
      setLoadingDateChange(true);
      setError(null);

      // Fetch attendance data for the new date
      const attendanceData = await apiRequest<AttendanceResponse[]>(
        `/api/attendance?batchId=${batchId}&date=${newDate}`,
      );

      // Fetch student data to get all students
      const studentData = await apiRequest<StudentResponse[]>(
        `/api/students/batch/${batchId}`,
      );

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
            status: att?.status ?? "ABSENT",
            uniformIssues: att?.uniformIssues ?? [],
            originalStatus: att?.status ?? "ABSENT",
            originalUniformIssues: att?.uniformIssues ?? [],
          };
        });

      setSelectedDate(newDate);
      setStudents(mapped);
      setShowDateDropdown(false);
      setSearch(""); // Reset search when changing date
    } catch (err) {
      let message: string = t.attendancePage.editAttendanceFailed;
      if (err instanceof ApiError) {
        const data = err.data as { message?: string } | null;
        message = data?.message ?? message;
      }
      setError(message);
      showToast({
        variant: "error",
        title: t.attendancePage.editAttendanceFailed,
        description: message,
      });
    } finally {
      setLoadingDateChange(false);
    }
  }

  function updateStatus(id: number, status: AttendanceStatus) {
    setStudents((current) =>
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

  function openUniformPopup(student: EditStudent) {
    if (student.status === "ABSENT") return;
    setSelectedStudent(student);
    setSelectedIssues(student.uniformIssues);
  }

  function toggleUniformItem(item: string) {
    setSelectedIssues((current) =>
      current.includes(item)
        ? current.filter((issue) => issue !== item)
        : [...current, item],
    );
  }

  function saveUniformIssues() {
    if (!selectedStudent) return;
    setStudents((current) =>
      current.map((student) =>
        student.id === selectedStudent.id
          ? { ...student, status: "PRESENT", uniformIssues: selectedIssues }
          : student,
      ),
    );
    setSelectedStudent(null);
    setSelectedIssues([]);
  }

  async function handleSave() {
    const hasChanges = students.some(
      (s) =>
        s.status !== s.originalStatus ||
        JSON.stringify([...s.uniformIssues].sort()) !==
          JSON.stringify([...s.originalUniformIssues].sort()),
    );

    if (!hasChanges) {
      onClose();
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      await apiRequest<AttendanceResponse[]>("/api/attendance", {
        method: "PUT",
        body: JSON.stringify({
          batchId,
          attendanceDate: selectedDate,
          students: students.map((s) => ({
            studentId: s.id,
            status: s.status,
            uniformIssues: s.status === "PRESENT" ? s.uniformIssues : [],
          })),
        }),
      });

      showToast({
        variant: "success",
        title: t.attendancePage.changesSavedSuccess,
        description: formatDisplayDate(selectedDate, locale),
      });

      onSaved();
    } catch (err) {
      let message: string = t.attendancePage.editAttendanceFailed;
      if (err instanceof ApiError) {
        const data = err.data as { message?: string } | null;
        message = data?.message ?? message;
      }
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

  const filteredStudents = students.filter((s) =>
    s.name.toLowerCase().includes(search.toLowerCase()),
  );

  const presentCount = students.filter((s) => s.status === "PRESENT").length;
  const absentCount = students.filter((s) => s.status === "ABSENT").length;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-90 bg-black/60 backdrop-blur-[1px]"
        onClick={submitting ? undefined : onClose}
        aria-hidden="true"
      />

      {/* Modal */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.attendancePage.editAttendanceTitle}
        className="fixed inset-0 z-100 flex items-center justify-center p-4 overflow-y-auto"
      >
        <div className="flex max-h-[92dvh] w-full max-w-2xl flex-col rounded-2xl bg-surface shadow-2xl my-auto">
          {/* Header with date picker */}
          <div className="flex shrink-0 items-start justify-between border-b border-border p-5">
            <div className="flex items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
                <Pencil size={18} />
              </span>
              <div>
                <h2 className="text-base font-bold text-text-primary">
                  {t.attendancePage.editAttendanceTitle}
                </h2>
                {/* Date picker dropdown - only show if multiple dates available */}
                {dateOptions.length > 1 ? (
                  <div className="relative mt-1">
                    <button
                      onClick={() => setShowDateDropdown(!showDateDropdown)}
                      disabled={loadingDateChange}
                      className="flex items-center gap-1 text-xs text-text-muted hover:text-primary transition disabled:opacity-50"
                    >
                      <CalendarDays size={12} />
                      <span>{formatDisplayDate(selectedDate, locale)}</span>
                      <ChevronDown size={12} />
                    </button>

                    {/* Dropdown menu */}
                    {showDateDropdown && (
                      <div className="absolute top-full left-0 mt-2 w-64 bg-surface border border-border rounded-lg shadow-lg z-50 max-h-48 overflow-y-auto">
                        {dateOptions.map((option) => (
                          <button
                            key={option.date}
                            onClick={() => void handleDateChange(option.date)}
                            disabled={loadingDateChange}
                            className={`w-full text-start px-4 py-2.5 text-sm border-b border-border last:border-b-0 hover:bg-primary-light/40 transition ${
                              selectedDate === option.date
                                ? "bg-primary-light text-primary font-semibold"
                                : "text-text-primary"
                            }`}
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="mt-0.5 flex items-center gap-1.5 text-xs text-text-muted">
                    <CalendarDays size={12} />
                    <span>{formatDisplayDate(selectedDate, locale)}</span>
                  </div>
                )}
              </div>
            </div>
            <button
              onClick={submitting ? undefined : onClose}
              disabled={submitting}
              className="rounded-lg p-1.5 text-text-muted transition hover:bg-surface-muted disabled:opacity-50"
              aria-label={t.common.close}
            >
              <X size={20} />
            </button>
          </div>

          {/* Stats strip */}
          <div className="flex shrink-0 items-center gap-3 border-b border-border bg-surface-muted/40 px-5 py-3">
            <div className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-primary" />
              <span className="text-xs font-semibold text-primary">
                {t.attendancePage.presentMetric}: {presentCount}
              </span>
            </div>
            <div className="h-3 w-px bg-border" />
            <div className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-rose-500" />
              <span className="text-xs font-semibold text-rose-600">
                {t.attendancePage.absentMetric}: {absentCount}
              </span>
            </div>
            <div className="ms-auto">
              <span className="text-xs text-text-muted">
                {t.attendancePage.totalStudentsMetric}: {students.length}
              </span>
            </div>
          </div>

          {/* Search */}
          <div className="shrink-0 px-5 py-3">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.attendancePage.searchStudentPlaceholder}
              className="w-full rounded-xl border border-border bg-surface px-3 py-2.5 text-sm outline-none focus:border-primary"
            />
          </div>

          {/* Error */}
          {error && (
            <div className="mx-5 shrink-0 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {/* Scrollable table body */}
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-2">
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full table-fixed">
                <thead className="sticky top-0 z-10 bg-[#F0FAF5]">
                  <tr className="text-xs font-bold">
                    <th className="sticky start-0 z-10 w-1/4 border-e border-border bg-[#F0FAF5] px-3 py-3 text-left">
                      {t.attendancePage.colName}
                    </th>
                    <th className="w-1/4 px-2 py-3 text-center text-primary text-left">
                      {t.attendancePage.colPresent}
                    </th>
                    <th className="w-1/4 px-2 py-3 text-center text-rose-600 text-left">
                      {t.attendancePage.colAbsent}
                    </th>
                    <th className="w-1/4 px-2 py-3 text-center text-amber-700 text-left">
                      {t.attendancePage.colUniformIssue}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((student) => (
                    <tr
                      key={student.id}
                      className="border-t border-border hover:bg-surface-muted/30"
                    >
                      <td className="sticky start-0 z-10 w-1/4 border-e border-border bg-surface px-3 py-3">
                        <p className="text-sm font-semibold leading-tight">
                          {student.name}
                        </p>
                        {student.uniformIssues.length > 0 && (
                          <p className="mt-0.5 text-[10px] font-medium text-amber-700">
                            {t.attendancePage.missingPrefix}{" "}
                            {student.uniformIssues.join(", ")}
                          </p>
                        )}
                      </td>

                      <td className="w-1/4 px-2 py-3 text-center">
                        <button
                          onClick={() => updateStatus(student.id, "PRESENT")}
                          aria-label={`${student.name} present`}
                          className={`size-9 rounded-xl border-2 text-lg font-bold transition ${
                            student.status === "PRESENT"
                              ? "border-primary bg-primary text-white"
                              : "border-slate-200 bg-white hover:border-primary/40"
                          }`}
                        >
                          {student.status === "PRESENT" ? "✓" : ""}
                        </button>
                      </td>

                      <td className="w-1/4 px-2 py-3 text-center">
                        <button
                          onClick={() => updateStatus(student.id, "ABSENT")}
                          aria-label={`${student.name} absent`}
                          className={`size-9 rounded-xl border-2 text-lg font-bold transition ${
                            student.status === "ABSENT"
                              ? "border-rose-600 bg-rose-600 text-white"
                              : "border-slate-200 bg-white hover:border-rose-300"
                          }`}
                        >
                          {student.status === "ABSENT" ? "×" : ""}
                        </button>
                      </td>

                      <td className="w-1/4 px-2 py-3 text-center">
                        <button
                          disabled={student.status === "ABSENT"}
                          onClick={() => openUniformPopup(student)}
                          aria-label={`Uniform issues for ${student.name}`}
                          className={`size-9 rounded-xl border-2 text-lg transition ${
                            student.uniformIssues.length > 0
                              ? "border-amber-500 bg-amber-500 text-white"
                              : "border-slate-200 bg-white hover:border-amber-300"
                          } disabled:cursor-not-allowed disabled:opacity-40`}
                        >
                          {student.uniformIssues.length > 0 ? "✓" : "+"}
                        </button>
                      </td>
                    </tr>
                  ))}

                  {filteredStudents.length === 0 && (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-8 text-center text-sm text-text-muted"
                      >
                        {t.studentsPage.noStudentsFound}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Footer actions */}
          <div className="flex shrink-0 gap-3 border-t border-border p-5">
            <button
              onClick={submitting ? undefined : onClose}
              disabled={submitting}
              className="flex-1 rounded-xl border border-border bg-surface py-3 text-sm font-semibold text-text-muted transition hover:bg-surface-muted disabled:opacity-50"
            >
              {t.attendancePage.cancelEdit}
            </button>
            <LoadingButton
              type="button"
              onClick={handleSave}
              isLoading={submitting}
              loadingText={t.attendancePage.savingChanges}
              className="flex-1 rounded-xl bg-primary py-3 text-sm font-bold text-white transition hover:opacity-90 disabled:opacity-50"
            >
              {t.attendancePage.saveChanges}
            </LoadingButton>
          </div>
        </div>
      </div>

      {/* Uniform popup — above the main modal */}
      {selectedStudent && (
        <div className="fixed inset-0 z-110 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-surface p-5 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-text-primary">
                  {t.attendancePage.uniformModalTitle}
                </h3>
                <p className="mt-0.5 text-sm text-text-muted">
                  {selectedStudent.name}
                </p>
              </div>
              <button
                onClick={() => {
                  setSelectedStudent(null);
                  setSelectedIssues([]);
                }}
                className="rounded-lg p-1 text-text-muted hover:bg-surface-muted"
                aria-label={t.common.close}
              >
                <X size={18} />
              </button>
            </div>

            <p className="mb-3 mt-4 text-sm font-semibold">
              {t.attendancePage.selectMissingUniform}
            </p>

            <div className="space-y-2">
              {uniformOptions[selectedStudent.gender].map((item) => (
                <label
                  key={item}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-border p-3 hover:bg-surface-muted/40"
                >
                  <input
                    type="checkbox"
                    checked={selectedIssues.includes(item)}
                    onChange={() => toggleUniformItem(item)}
                    className="size-4 accent-[#0F5A3E]"
                  />
                  <span className="text-sm font-medium">
                    {item.replace(/_/g, " ")}
                  </span>
                </label>
              ))}
            </div>

            <div className="mt-5 flex gap-3">
              <button
                onClick={() => {
                  setSelectedStudent(null);
                  setSelectedIssues([]);
                }}
                className="flex-1 rounded-xl border border-border py-2.5 text-sm font-semibold"
              >
                {t.common.cancel}
              </button>
              <button
                onClick={saveUniformIssues}
                className="flex-1 rounded-xl bg-primary py-2.5 text-sm font-semibold text-white"
              >
                {t.common.save}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
