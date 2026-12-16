"use client";

import { useState } from "react";
import LoadingButton from "@/components/ui/LoadingButton";
import type { Student } from "@/components/teacher/students/StudentScreen";
import { useLanguage } from "@/providers/LanguageProvider";

interface DeleteStudentModalProps {
  student: Student | null;
  onClose: () => void;
  onConfirm: (studentId: number) => Promise<void>;
}

export default function DeleteStudentModal({
  student,
  onClose,
  onConfirm,
}: DeleteStudentModalProps) {
  const { t } = useLanguage();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  if (!student) return null;

  async function handleDelete() {
    if (!student) return;

    setDeleting(true);
    setError("");

    try {
      await onConfirm(student.id);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete student.",
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={() => !deleting && onClose()}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-surface p-5 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-2xl text-red-600">
          !
        </div>

        <h2 className="mt-4 text-lg font-bold">
          {t.studentsPage.deleteStudentModalTitle}
        </h2>

        <p className="mt-2 text-sm text-text-muted">
          {t.studentsPage.deleteStudentConfirmPrefix}{" "}
          <span className="font-semibold text-text-primary">
            {student.fullName}
          </span>
          {t.studentsPage.deleteStudentConfirmSuffix}
        </p>

        {error && <p className="mt-3 text-sm text-red-500">{error}</p>}

        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="rounded-xl bg-surface-muted py-3 text-sm font-semibold disabled:opacity-50"
          >
            {t.common.cancel}
          </button>

          <LoadingButton
            type="button"
            onClick={handleDelete}
            isLoading={deleting}
            loadingText={t.common.deleting}
            className="rounded-xl bg-red-600 py-3 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
          >
            {t.common.delete}
          </LoadingButton>
        </div>
      </div>
    </div>
  );
}
