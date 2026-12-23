"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarDays, Users, Pencil, X, Check } from "lucide-react";
import { apiRequest, ApiError } from "@/lib/api/api-client";
import LoadingButton from "@/components/ui/LoadingButton";
import {
  CardSkeleton,
  LoadingReveal,
  TableSkeleton,
} from "@/components/ui/Skeleton";
import { useLanguage } from "@/providers/LanguageProvider";
import { useToast } from "@/providers/ToastProvider";

type AttendanceStatus = "PRESENT" | "ABSENT" | null;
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
  status: "PRESENT" | "ABSENT";
  uniformIssues: string[];
  markedVia: string;
  markedAt: string;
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

interface MarkAttendanceProps {
  batchId: number;
  teacherMarked?: boolean;
  checkingTeacherAttendance?: boolean;
  onRequireTeacherAttendance?: () => void;
}

const uniformOptions: Record<Gender, string[]> = {
  BOY: ["KURTA", "PAJAMA", "IMAMA", "ID_CARD"],
  GIRL: ["SCARF", "SHALWAR", "KAMIZ", "ID_CARD"],
};

function getLocalDate(date?: Date) {
  const today = date ?? new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function isSunday(date: string): boolean {
  return new Date(`${date}T00:00:00`).getDay() === 0;
}

export default function MarkAttendance({
  batchId,
  teacherMarked = true,
  checkingTeacherAttendance = false,
  onRequireTeacherAttendance,
}: MarkAttendanceProps) {
  const { language, t } = useLanguage();
  const { showToast } = useToast();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editingDate, setEditingDate] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");

  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [selectedIssues, setSelectedIssues] = useState<string[]>([]);

  const [formattedDate, setFormattedDate] = useState("");
  const [formattedDay, setFormattedDay] = useState("");

  const today = getLocalDate();
  const holiday = isSunday(today);

  const loadAttendance = useCallback(async (date?: string) => {
    try {
      setLoading(true);
      setError("");
      setSuccess("");

      const targetDate = date ?? getLocalDate();

      const [studentData, attendanceData] = await Promise.all([
        apiRequest<StudentResponse[]>(`/api/students/batch/${batchId}`),
        apiRequest<AttendanceResponse[]>(
          `/api/attendance?batchId=${batchId}&date=${targetDate}`,
        ),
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
            status: attendance?.status ?? null,
            uniformIssues: attendance?.uniformIssues ?? [],
            alreadyMarked: Boolean(attendance),
            originalStatus: attendance?.status ?? null,
            originalUniformIssues: attendance?.uniformIssues ?? [],
          };
        });

      setStudents(mappedStudents);

      const dateObj = targetDate === getLocalDate()
        ? new Date()
        : new Date(`${targetDate}T00:00:00`);
      const locale = language === "ur" ? "ur-PK" : "en-GB";

      setFormattedDate(
        dateObj.toLocaleDateString(locale, {
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
      );

      setFormattedDay(
        dateObj.toLocaleDateString(language === "ur" ? "ur-PK" : "en-US", {
          weekday: "long",
        }),
      );
    } catch {
      setError(t.attendancePage.failedLoadAttendance);
    } finally {
      setLoading(false);
    }
  }, [batchId, language, t.attendancePage.failedLoadAttendance]);

  useEffect(() => {
    loadAttendance();
  }, [loadAttendance]);

  function startEdit() {
    setEditing(true);
    setEditingDate(today);
  }

  function startEditForDate(date: string) {
    setEditing(true);
    setEditingDate(date);
    loadAttendance(date);
  }

  function cancelEdit() {
    setEditing(false);
    setEditingDate(null);
    loadAttendance(today);
  }

  function updateStatus(id: number, status: AttendanceStatus) {
    if (holiday && !editing) return;

    setStudents((current) =>
      current.map((student) =>
        student.id === id && (!student.alreadyMarked || editing)
          ? {
              ...student,
              status,
              uniformIssues: status === "ABSENT" ? [] : student.uniformIssues,
            }
          : student,
      ),
    );
  }

  // Uniform issue can now be selected directly.
  function openUniformPopup(student: Student) {
    if ((student.alreadyMarked || holiday) && !editing) return;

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

  // Saving uniform issues automatically marks the student PRESENT.
  function saveUniformIssues() {
    if (!selectedStudent) return;

    setStudents((current) =>
      current.map((student) =>
        student.id === selectedStudent.id
          ? {
              ...student,
              status: "PRESENT",
              uniformIssues: selectedIssues,
            }
          : student,
      ),
    );

    setSelectedStudent(null);
    setSelectedIssues([]);
  }

  async function submitAttendance() {
    if (holiday) {
      setError(t.attendancePage.sundayHolidayError);
      return;
    }

    if (!checkingTeacherAttendance && !teacherMarked) {
      setError(t.attendancePage.pleaseMarkYourAttendanceFirst);
      onRequireTeacherAttendance?.();
      return;
    }

    const pendingStudents = students.filter(
      (student) => !student.alreadyMarked,
    );

    if (pendingStudents.length === 0) {
      setError(t.attendancePage.alreadySubmittedError);
      return;
    }

    const unmarkedStudents = pendingStudents.filter(
      (student) => student.status === null,
    );

    if (unmarkedStudents.length > 0) {
      setError(
        `${t.attendancePage.markAllStudentsErrorPrefix} ${unmarkedStudents.length}`,
      );
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      const response = await apiRequest<AttendanceResponse[]>(
        "/api/attendance",
        {
          method: "POST",
          body: JSON.stringify({
            batchId,
            attendanceDate: getLocalDate(),
            students: pendingStudents.map((student) => ({
              studentId: student.id,
              status: student.status,
              uniformIssues:
                student.status === "PRESENT" ? student.uniformIssues : [],
            })),
          }),
        },
      );

      const savedAttendance = new Map(
        response.map((record) => [record.studentId, record]),
      );

      setStudents((current) =>
        current.map((student) => {
          const saved = savedAttendance.get(student.id);

          if (!saved) return student;

          return {
            ...student,
            status: saved.status,
            uniformIssues: saved.uniformIssues ?? [],
            alreadyMarked: true,
            originalStatus: saved.status,
            originalUniformIssues: saved.uniformIssues ?? [],
          };
        }),
      );

      setSuccess(t.attendancePage.attendanceSubmittedSuccess);
      showToast({
        variant: "success",
        title: t.attendancePage.attendanceSubmittedToastTitle,
        description: `${t.attendancePage.attendanceSubmittedToastDescPrefix} ${pendingStudents.length}`,
      });
      } catch (err) {
      let message: string = t.attendancePage.unableToSubmitAttendance;

      if (err instanceof ApiError) {
        const data = err.data as { message?: string } | null;
        message = data?.message ?? t.attendancePage.unableToSubmitAttendance;
      }

      setError(message);

      showToast({
        variant: "error",
        title: t.attendancePage.attendanceSubmitFailedTitle,
        description: message,
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function saveEditedAttendance() {
    if (!editingDate) return;

    const hasChanges = students.some(
      (student) =>
        student.status !== student.originalStatus ||
        JSON.stringify(student.uniformIssues.sort()) !==
          JSON.stringify(student.originalUniformIssues.sort()),
    );

    if (!hasChanges) {
      setEditing(false);
      setEditingDate(null);
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      const studentsToUpdate = students.map((student) => ({
        studentId: student.id,
        status: student.status as "PRESENT" | "ABSENT",
        uniformIssues:
          student.status === "PRESENT" ? student.uniformIssues : [],
      }));

      await apiRequest<AttendanceResponse[]>("/api/attendance", {
        method: "PUT",
        body: JSON.stringify({
          batchId,
          attendanceDate: editingDate,
          students: studentsToUpdate,
        }),
      });

      setStudents((current) =>
        current.map((student) => ({
          ...student,
          alreadyMarked: true,
          originalStatus: student.status,
          originalUniformIssues: student.uniformIssues,
        })),
      );

      setSuccess(t.attendancePage.changesSavedSuccess);
      setEditing(false);
      setEditingDate(null);
      
      showToast({
        variant: "success",
        title: t.attendancePage.changesSavedSuccess,
        description: `${t.attendancePage.editAttendanceTitle}: ${formattedDate}`,
      });
    } catch (err) {
      let message: string = t.attendancePage.editAttendanceFailed;

      if (err instanceof ApiError) {
        const data = err.data as { message?: string } | null;
        message = data?.message ?? t.attendancePage.editAttendanceFailed;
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

  const filteredStudents = students.filter((student) => {
    const matchesSearch = student.name
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesFilter =
      filter === "ALL" ||
      (filter === "PRESENT" && student.status === "PRESENT") ||
      (filter === "ABSENT" && student.status === "ABSENT") ||
      (filter === "UNIFORM" && student.uniformIssues.length > 0);

    return matchesSearch && matchesFilter;
  });

  const pendingCount = students.filter(
    (student) => !student.alreadyMarked,
  ).length;

  if (loading) {
    return (
      <div className="space-y-4">
        <CardSkeleton lines={2} />
        <TableSkeleton
          rows={5}
          columns={4}
          label={t.attendancePage.loadingStudentsAttendance}
        />
      </div>
    );
  }

  if (error && students.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-6 text-center">
        <p className="text-sm text-red-600">{error}</p>
          <button
            onClick={() => void loadAttendance()}
            className="mt-4 rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-white"
          >
            {t.common.retry}
          </button>
      </div>
    );
  }

  return (
    <LoadingReveal>
      <section className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-3.5 rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
              <CalendarDays size={20} />
            </span>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-text-muted">
                {t.attendancePage.todaysDateDay}
              </p>
              <h2 className="mt-0.5 text-base font-bold text-text-primary">
                {formattedDate}
              </h2>
              <p className="text-xs font-medium text-primary">{formattedDay}</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 rounded-2xl border border-border bg-surface p-3 shadow-sm">
            <div className="flex flex-col justify-center rounded-xl bg-surface-muted/70 px-3 py-2.5">
              <p className="flex items-center gap-1 text-[11px] font-medium text-text-muted">
                <Users size={12} className="text-primary" />
                {t.attendancePage.totalStudentsMetric}
              </p>
              <p className="mt-1 text-xl font-bold tabular-nums text-text-primary">
                {students.length}
              </p>
            </div>

            <div className="flex flex-col justify-center rounded-xl bg-emerald-50/80 px-3 py-2.5">
              <p className="text-[11px] font-medium text-primary-dark">
                {t.attendancePage.presentMetric}
              </p>
              <p className="mt-1 text-xl font-bold tabular-nums text-primary">
                {
                  students.filter(
                    (student) =>
                      student.alreadyMarked && student.status === "PRESENT",
                  ).length
                }
              </p>
            </div>

            <div className="flex flex-col justify-center rounded-xl bg-rose-50/80 px-3 py-2.5">
              <p className="text-[11px] font-medium text-rose-700">
                {t.attendancePage.absentMetric}
              </p>
              <p className="mt-1 text-xl font-bold tabular-nums text-rose-600">
                {
                  students.filter(
                    (student) =>
                      student.alreadyMarked && student.status === "ABSENT",
                  ).length
                }
              </p>
            </div>
          </div>
        </div>

        {holiday && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-medium text-amber-800">
            {t.attendancePage.sundayHolidayBanner}
          </div>
        )}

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

        <div className="flex gap-2">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t.attendancePage.searchStudentPlaceholder}
            className="min-w-0 flex-1 rounded-xl border border-border bg-surface px-3 py-3 text-sm outline-none focus:border-primary"
          />

          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            className="w-32 rounded-xl border border-border bg-surface px-2 text-sm outline-none focus:border-primary"
          >
            <option value="ALL">{t.attendancePage.filterAll}</option>
            <option value="PRESENT">{t.attendancePage.filterPresent}</option>
            <option value="ABSENT">{t.attendancePage.filterAbsent}</option>
            <option value="UNIFORM">{t.attendancePage.filterUniform}</option>
          </select>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
          <table className="w-full min-w-[390px] text-start sm:min-w-full">
            <thead className="bg-[#F0FAF5]">
              <tr className="text-xs font-bold">
                <th className="sticky start-0 z-10 w-[145px] min-w-[145px] max-w-[165px] border-e border-border bg-[#F0FAF5] px-3 py-5 sm:w-auto sm:max-w-none">
                  {t.attendancePage.colName}
                </th>
                <th className="w-[72px] min-w-[72px] px-2 py-5 text-center text-primary sm:w-auto">
                  {t.attendancePage.colPresent}
                </th>
                <th className="w-[72px] min-w-[72px] px-2 py-5 text-center text-rose-600 sm:w-auto">
                  {t.attendancePage.colAbsent}
                </th>
                <th className="min-w-[100px] px-2 py-5 text-center text-amber-700 sm:w-auto">
                  {t.attendancePage.colUniformIssue}
                </th>
              </tr>
            </thead>

            <tbody>
              {filteredStudents.map((student) => (
                <tr key={student.id} className="border-t border-border">
                  <td className="sticky start-0 z-10 w-[145px] min-w-[145px] max-w-[165px] border-e border-border bg-surface px-3 py-4 sm:w-auto sm:max-w-none">
                    <p className="text-sm font-bold">{student.name}</p>

                    {student.uniformIssues.length > 0 && (
                      <p className="mt-1 text-[10px] font-semibold text-amber-700">
                        {t.attendancePage.missingPrefix}{" "}
                        {student.uniformIssues.join(", ")}
                      </p>
                    )}

                    {student.alreadyMarked && (
                      <p className="mt-1 text-[10px] font-semibold text-text-muted">
                        {t.attendancePage.alreadySubmitted}
                      </p>
                    )}
                  </td>

                  <td className="px-2 py-4 text-center">
                    <button
                      disabled={holiday || (!editing && student.alreadyMarked)}
                      onClick={() => updateStatus(student.id, "PRESENT")}
                      aria-label={`Mark ${student.name} present`}
                      className={`size-9 rounded-xl border-2 text-lg font-bold ${
                        student.status === "PRESENT"
                          ? "border-primary bg-primary text-white"
                          : "border-slate-200 bg-white"
                      } disabled:cursor-not-allowed disabled:opacity-70`}
                    >
                      {student.status === "PRESENT" ? "✓" : ""}
                    </button>
                  </td>

                  <td className="px-2 py-4 text-center">
                    <button
                      disabled={holiday || (!editing && student.alreadyMarked)}
                      onClick={() => updateStatus(student.id, "ABSENT")}
                      aria-label={`Mark ${student.name} absent`}
                      className={`size-9 rounded-xl border-2 text-lg font-bold ${
                        student.status === "ABSENT"
                          ? "border-rose-600 bg-rose-600 text-white"
                          : "border-slate-200 bg-white"
                      } disabled:cursor-not-allowed disabled:opacity-70`}
                    >
                      {student.status === "ABSENT" ? "×" : ""}
                    </button>
                  </td>

                  <td className="px-2 py-4 text-center">
                    <button
                      disabled={holiday || student.status === "ABSENT" || (!editing && student.alreadyMarked)}
                      onClick={() => openUniformPopup(student)}
                      aria-label={`Select uniform issues for ${student.name}`}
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

          {filteredStudents.length === 0 && (
            <p className="p-6 text-center text-sm text-text-muted">
              {t.studentsPage.noStudentsFound}
            </p>
          )}
        </div>

        <LoadingButton
          type="button"
          onClick={editing ? saveEditedAttendance : submitAttendance}
          isLoading={submitting}
          loadingText={editing ? t.attendancePage.savingChanges : t.common.submitting}
          disabled={holiday || (!editing && pendingCount === 0) || (editing && submitting)}
          className="w-full rounded-2xl bg-primary px-4 py-5 text-base font-bold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {editing
            ? t.attendancePage.saveChanges
            : holiday
              ? t.attendancePage.sundayUnavailableButton
              : pendingCount === 0
                ? `✓ ${t.attendancePage.attendanceAlreadySubmitted}`
                : `✓ ${t.attendancePage.submitBatchAttendance}`}
        </LoadingButton>

        {/* Edit Attendance Button - Show after submission */}
        {!editing && students.length > 0 && students.some(s => s.alreadyMarked) && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={startEdit}
              className="flex-1 flex items-center justify-center gap-2 rounded-2xl border border-primary bg-primary-light px-4 py-4 text-base font-bold text-primary transition hover:opacity-90"
            >
              <Pencil size={18} />
              {t.attendancePage.editTodayAttendance}
            </button>
          </div>
        )}

        {/* Cancel Edit Button */}
        {editing && (
          <button
            type="button"
            onClick={cancelEdit}
            disabled={submitting}
            className="w-full rounded-2xl border border-border bg-surface px-4 py-4 text-base font-semibold text-text-muted transition hover:bg-surface-muted disabled:opacity-50"
          >
            {t.attendancePage.cancelEdit}
          </button>
        )}

        {selectedStudent && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-md rounded-2xl bg-surface p-5 shadow-xl">
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-lg font-bold">
                    {t.attendancePage.uniformModalTitle}
                  </h2>
                  <p className="mt-1 text-sm text-text-secondary">
                    {selectedStudent.name}
                  </p>
                </div>

                <button
                  onClick={() => setSelectedStudent(null)}
                  className="text-xl text-text-muted"
                  aria-label={t.common.close}
                >
                  ×
                </button>
              </div>

              <p className="mb-3 mt-5 text-sm font-semibold">
                {t.attendancePage.selectMissingUniform}
              </p>

              <div className="space-y-3">
                {uniformOptions[selectedStudent.gender].map((item) => (
                  <label
                    key={item}
                    className="flex cursor-pointer items-center gap-3 rounded-xl border border-border p-3"
                  >
                    <input
                      type="checkbox"
                      checked={selectedIssues.includes(item)}
                      onChange={() => toggleUniformItem(item)}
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
                    setSelectedStudent(null);
                    setSelectedIssues([]);
                  }}
                  className="flex-1 rounded-xl border border-border py-3 text-sm font-semibold"
                >
                  {t.common.cancel}
                </button>

                <button
                  onClick={saveUniformIssues}
                  className="flex-1 rounded-xl bg-primary py-3 text-sm font-semibold text-white"
                >
                  {t.common.save}
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </LoadingReveal>
  );
}
