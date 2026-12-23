"use client";

import { useState } from "react";
import { X, CalendarDays, Pencil } from "lucide-react";
import { apiRequest, ApiError } from "@/lib/api/api-client";
import LoadingButton from "@/components/ui/LoadingButton";
import { useLanguage } from "@/providers/LanguageProvider";
import { useToast } from "@/providers/ToastProvider";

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

interface EditAttendanceModalProps {
  batchId: number;
  date: string;
  students: EditStudent[];
  onClose: () => void;
  onSaved: () => void;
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
  date,
  students: initialStudents,
  onClose,
  onSaved,
}: EditAttendanceModalProps) {
  const { language, t } = useLanguage();
  const { showToast } = useToast();
  const locale = language === "ur" ? "ur-PK" : "en-IN";

  const [students, setStudents] = useState<EditStudent[]>(initialStudents);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  // Uniform popup state
  const [selectedStudent, setSelectedStudent] = useState<EditStudent | null>(null);
  const [selectedIssues, setSelectedIssues] = useState<string[]>([]);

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
          attendanceDate: date,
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
        description: formatDisplayDate(date, locale),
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
        className="fixed inset-0 z-[90] bg-black/60 backdrop-blur-[1px]"
        onClick={submitting ? undefined : onClose}
        aria-hidden="true"
      />

      {/* Modal */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.attendancePage.editAttendanceTitle}
        className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      >
        <div className="flex max-h-[92dvh] w-full max-w-2xl flex-col rounded-2xl bg-surface shadow-2xl">

          {/* Header */}
          <div className="flex shrink-0 items-start justify-between border-b border-border p-5">
            <div className="flex items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
                <Pencil size={18} />
              </span>
              <div>
                <h2 className="text-base font-bold text-text-primary">
                  {t.attendancePage.editAttendanceTitle}
                </h2>
                <div className="mt-0.5 flex items-center gap-1.5 text-xs text-text-muted">
                  <CalendarDays size={12} />
                  <span>{formatDisplayDate(date, locale)}</span>
                </div>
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
              <table className="w-full min-w-[380px] text-start">
                <thead className="sticky top-0 z-10 bg-[#F0FAF5]">
                  <tr className="text-xs font-bold">
                    <th className="sticky start-0 z-10 w-[150px] min-w-[150px] border-e border-border bg-[#F0FAF5] px-3 py-3 text-start">
                      {t.attendancePage.colName}
                    </th>
                    <th className="w-[72px] min-w-[72px] px-2 py-3 text-center text-primary">
                      {t.attendancePage.colPresent}
                    </th>
                    <th className="w-[72px] min-w-[72px] px-2 py-3 text-center text-rose-600">
                      {t.attendancePage.colAbsent}
                    </th>
                    <th className="min-w-[90px] px-2 py-3 text-center text-amber-700">
                      {t.attendancePage.colUniformIssue}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((student) => (
                    <tr key={student.id} className="border-t border-border hover:bg-surface-muted/30">
                      <td className="sticky start-0 z-10 w-[150px] min-w-[150px] border-e border-border bg-surface px-3 py-3">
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

                      <td className="px-2 py-3 text-center">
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

                      <td className="px-2 py-3 text-center">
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

                      <td className="px-2 py-3 text-center">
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
                      <td colSpan={4} className="px-4 py-8 text-center text-sm text-text-muted">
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
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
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
