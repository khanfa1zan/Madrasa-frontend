<<<<<<< HEAD

=======
>>>>>>> 226977101163bd5d4e3368af8c22fa74e7debbcc
"use client";

import type { Student } from "@/components/teacher/students/StudentScreen";

interface DeleteStudentModalProps {
  student: Student | null;
  onClose: () => void;
  onConfirm: (studentId: number) => void;
}

export default function DeleteStudentModal({
  student,
  onClose,
  onConfirm,
}: DeleteStudentModalProps) {
  if (!student) return null;

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-surface p-5 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-2xl text-red-600">
          !
        </div>

<<<<<<< HEAD
        <h2 className="mt-4 text-lg font-bold">
          Delete Student?
        </h2>
=======
        <h2 className="mt-4 text-lg font-bold">Delete Student?</h2>
>>>>>>> 226977101163bd5d4e3368af8c22fa74e7debbcc

        <p className="mt-2 text-sm text-text-muted">
          Are you sure you want to delete{" "}
          <span className="font-semibold text-text-primary">
            {student.fullName}
          </span>
          ? This action cannot be undone.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-surface-muted py-3 text-sm font-semibold"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={() => onConfirm(student.id)}
            className="rounded-xl bg-red-600 py-3 text-sm font-semibold text-white hover:bg-red-700"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
