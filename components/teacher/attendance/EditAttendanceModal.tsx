"use client";

import { useState } from "react";
import { CalendarDays, Pencil, X } from "lucide-react";
import { apiRequest, ApiError } from "@/lib/api/api-client";
import AttendanceDatePicker, {
  getLocalIsoDate,
  isSundayIsoDate,
  SUNDAY_HOLIDAY_MESSAGE,
} from "@/components/ui/AttendanceDatePicker";
import LoadingButton from "@/components/ui/LoadingButton";
import { speakAttendanceConfirmation } from "@/lib/speech/attendanceVoice";
import { useLanguage } from "@/providers/LanguageProvider";
import { useToast } from "@/providers/ToastProvider";
import { useScrollLock } from "@/hooks/useScrollLock";

type AttendanceStatus = "PRESENT" | "ABSENT";
type Gender = "BOY" | "GIRL";

export interface EditStudent {
  id: number;
  name: string;
  gender: Gender;
  status: AttendanceStatus | null;
  uniformIssues: string[];
  originalStatus: AttendanceStatus | null;
  originalUniformIssues: string[];
  hasExistingRecord?: boolean;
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
  availableDates?: string[];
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

function normalizeStudents(list: EditStudent[]): EditStudent[] {
  return list.map((student) => ({
    ...student,
    hasExistingRecord:
      student.hasExistingRecord ?? student.originalStatus !== null,
  }));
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

  const [selectedDate, setSelectedDate] = useState(initialDate);
  const [loadingDateChange, setLoadingDateChange] = useState(false);

  const [students, setStudents] = useState<EditStudent[]>(() =>
    normalizeStudents(initialStudents),
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const [selectedStudent, setSelectedStudent] = useState<EditStudent | null>(
    null,
  );
  const [selectedIssues, setSelectedIssues] = useState<string[]>([]);

  useScrollLock(true);

  const isHoliday = isSundayIsoDate(selectedDate);
  const hasExistingRecords = students.some((s) => s.hasExistingRecord);
  const isUnmarkedDateState = students.length > 0 && !hasExistingRecords;

  async function handleDateChange(newDate: string) {
    if (isSundayIsoDate(newDate)) {
      showToast({
        variant: "error",
        title: t.attendancePage.legendHoliday,
        description: SUNDAY_HOLIDAY_MESSAGE,
      });
      return;
    }

    if (newDate === selectedDate) {
      return;
    }

    try {
      setLoadingDateChange(true);
      setError(null);

      const [attendanceData, studentData] = await Promise.all([
        apiRequest<AttendanceResponse[]>(
          `/api/attendance?batchId=${batchId}&date=${newDate}`,
        ),
        apiRequest<StudentResponse[]>(`/api/students/batch/${batchId}`),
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

      setSelectedDate(newDate);
      setStudents(mapped);
      setSearch("");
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
    if (isHoliday || submitting || loadingDateChange) return;

    setError(null);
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
    if (student.status === "ABSENT" || isHoliday || submitting) return;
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
    if (submitting || loadingDateChange) return;

    if (isHoliday) {
      setError(SUNDAY_HOLIDAY_MESSAGE);
      showToast({
        variant: "error",
        title: t.attendancePage.legendHoliday,
        description: SUNDAY_HOLIDAY_MESSAGE,
      });
      return;
    }

    const existingStudentsToUpdate = students.filter(
      (s) => s.hasExistingRecord && s.status !== null,
    );
    const newlyMarkedStudents = students.filter(
      (s) => !s.hasExistingRecord && s.status !== null,
    );
    const unmarkedStudents = students.filter((s) => s.status === null);

    // Every eligible student must be marked PRESENT or ABSENT before submitting/saving.
    if (unmarkedStudents.length > 0) {
      const validationMessage = `Baraye meherbani sabhi talaba ki attendance mark karein. Baqi: ${unmarkedStudents.length}`;
      setError(validationMessage);
      showToast({
        variant: "error",
        title: validationMessage,
        position: "bottom-center",
      });
      return;
    }

    const hasExistingChanges = existingStudentsToUpdate.some(
      (s) =>
        s.status !== s.originalStatus ||
        JSON.stringify([...s.uniformIssues].sort()) !==
          JSON.stringify([...s.originalUniformIssues].sort()),
    );

    if (!hasExistingChanges && newlyMarkedStudents.length === 0) {
      onClose();
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      if (hasExistingChanges) {
        await apiRequest<AttendanceResponse[]>("/api/attendance", {
          method: "PUT",
          body: JSON.stringify({
            batchId,
            attendanceDate: selectedDate,
            students: existingStudentsToUpdate.map((s) => ({
              studentId: s.id,
              status: s.status,
              uniformIssues: s.status === "PRESENT" ? s.uniformIssues : [],
            })),
          }),
        });
      }

      if (newlyMarkedStudents.length > 0) {
        await apiRequest<AttendanceResponse[]>("/api/attendance", {
          method: "POST",
          body: JSON.stringify({
            batchId,
            attendanceDate: selectedDate,
            students: newlyMarkedStudents.map((s) => ({
              studentId: s.id,
              status: s.status,
              uniformIssues: s.status === "PRESENT" ? s.uniformIssues : [],
            })),
          }),
        });
      }

      if (!hasExistingRecords && newlyMarkedStudents.length > 0) {
        showToast({
          variant: "success",
          title: t.attendancePage.attendanceSubmittedToastTitle,
          description: `${t.attendancePage.attendanceSubmittedToastDescPrefix} ${newlyMarkedStudents.length}`,
        });
        speakAttendanceConfirmation("STUDENT");
      } else {
        showToast({
          variant: "success",
          title: t.attendancePage.changesSavedSuccess,
          description: formatDisplayDate(selectedDate, locale),
        });
      }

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
      <div
        className="fixed inset-0 z-90 bg-black/60 backdrop-blur-[1px]"
        onClick={submitting ? undefined : onClose}
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.attendancePage.editAttendanceTitle}
        className="fixed inset-0 z-100 flex items-center justify-center overflow-y-auto p-4"
      >
        <div className="my-auto flex max-h-[92dvh] w-full max-w-2xl flex-col rounded-2xl bg-surface shadow-2xl">
          {/* Header with Sunday-aware calendar date picker */}
          <div className="flex shrink-0 flex-wrap items-start justify-between gap-3 border-b border-border p-5">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
                <Pencil size={18} />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold text-text-primary">
                  {hasExistingRecords
                    ? t.attendancePage.editAttendanceTitle
                    : "Mark / Edit Attendance"}
                </h2>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <AttendanceDatePicker
                    value={selectedDate}
                    onChange={(newDate) => void handleDateChange(newDate)}
                    maxDate={getLocalIsoDate()}
                    locale={locale}
                    disabled={submitting || loadingDateChange}
                    highlightedDates={new Set(availableDates)}
                    ariaLabel={t.attendancePage.selectEditDate}
                    className="w-full max-w-[230px]"
                  />
                  {loadingDateChange && (
                    <span className="inline-flex items-center gap-1.5 text-xs text-text-muted">
                      <CalendarDays size={13} className="animate-pulse" />
                      {t.common.loading}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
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

          {/* Empty state banner for unmarked date */}
          {isUnmarkedDateState && !isHoliday && (
            <div className="mx-5 mb-2 shrink-0 rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-xs font-medium text-primary-dark sm:text-sm">
              No attendance records found for this date. You can mark attendance now.
            </div>
          )}

          {/* Sunday Holiday warning */}
          {isHoliday && (
            <div className="mx-5 mb-2 shrink-0 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800 sm:text-sm">
              {SUNDAY_HOLIDAY_MESSAGE}
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="mx-5 mb-2 shrink-0 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {/* Scrollable table body */}
          <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-2">
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full table-fixed">
                <thead className="sticky top-0 z-10 bg-[#F0FAF5]">
                  <tr className="text-xs font-bold">
                    <th className="sticky start-0 z-10 w-1/4 border-e border-border bg-[#F0FAF5] px-3 py-3 text-start">
                      {t.attendancePage.colName}
                    </th>
                    <th className="w-1/4 px-2 py-3 text-center text-primary">
                      {t.attendancePage.colPresent}
                    </th>
                    <th className="w-1/4 px-2 py-3 text-center text-rose-600">
                      {t.attendancePage.colAbsent}
                    </th>
                    <th className="w-1/4 px-2 py-3 text-center text-amber-700">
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
                          type="button"
                          disabled={isHoliday || submitting || loadingDateChange}
                          onClick={() => updateStatus(student.id, "PRESENT")}
                          aria-label={`${student.name} present`}
                          className={`size-9 rounded-xl border-2 text-lg font-bold transition ${
                            student.status === "PRESENT"
                              ? "border-primary bg-primary text-white"
                              : "border-slate-200 bg-white hover:border-primary/40"
                          } disabled:cursor-not-allowed disabled:opacity-50`}
                        >
                          {student.status === "PRESENT" ? "✓" : ""}
                        </button>
                      </td>

                      <td className="w-1/4 px-2 py-3 text-center">
                        <button
                          type="button"
                          disabled={isHoliday || submitting || loadingDateChange}
                          onClick={() => updateStatus(student.id, "ABSENT")}
                          aria-label={`${student.name} absent`}
                          className={`size-9 rounded-xl border-2 text-lg font-bold transition ${
                            student.status === "ABSENT"
                              ? "border-rose-600 bg-rose-600 text-white"
                              : "border-slate-200 bg-white hover:border-rose-300"
                          } disabled:cursor-not-allowed disabled:opacity-50`}
                        >
                          {student.status === "ABSENT" ? "×" : ""}
                        </button>
                      </td>

                      <td className="w-1/4 px-2 py-3 text-center">
                        <button
                          type="button"
                          disabled={
                            isHoliday ||
                            submitting ||
                            loadingDateChange ||
                            student.status === "ABSENT"
                          }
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
              type="button"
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
              disabled={isHoliday || loadingDateChange || students.length === 0}
              className="flex-1 rounded-xl bg-primary py-3 text-sm font-bold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {hasExistingRecords
                ? t.attendancePage.saveChanges
                : t.attendancePage.submitBatchAttendance}
            </LoadingButton>
          </div>
        </div>
      </div>

      {/* Uniform popup */}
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
                type="button"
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
                type="button"
                onClick={() => {
                  setSelectedStudent(null);
                  setSelectedIssues([]);
                }}
                className="flex-1 rounded-xl border border-border py-2.5 text-sm font-semibold"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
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
