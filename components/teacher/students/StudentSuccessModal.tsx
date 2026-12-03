
"use client";

import type { Student } from "@/components/teacher/students/StudentScreen";

interface StudentSuccessModalProps {
  student: Student;
  onClose: () => void;
}

export default function StudentSuccessModal({
  student,
  onClose,
}: StudentSuccessModalProps) {
  const initials = student.fullName
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      <div className="fixed inset-0 z-[110] bg-black/40 backdrop-blur-sm" />

      <div className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto p-4">
        <div className="my-auto w-full max-w-sm space-y-5 rounded-2xl bg-surface p-5 shadow-2xl">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary-light text-3xl font-bold text-primary">
              ✓
            </div>

            <h2 className="mt-4 text-lg font-bold text-primary">
              Student Added Successfully!
            </h2>

            <p className="mt-2 text-sm text-text-muted">
              {student.fullName} has been added to the student list.
            </p>
          </div>

          <div className="space-y-4 rounded-xl bg-surface-muted p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-light font-bold text-primary">
                {initials}
              </div>

              <div>
                <p className="font-semibold">{student.fullName}</p>
                <p className="text-xs text-text-muted">
                  New Admission
                </p>
              </div>
            </div>

            <div className="space-y-3 border-t border-border pt-3 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-text-muted">Roll Number</span>
                <span className="font-semibold">{student.rollNumber}</span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-text-muted">Guardian Phone</span>
                <span className="font-semibold">{student.parentWhatsApp}</span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-text-muted">Gender</span>
                <span className="font-semibold">{student.gender}</span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-text-muted">Address</span>
                <span className="max-w-[60%] text-right font-semibold">
                  {student.address}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl bg-primary py-3 text-sm font-semibold text-white transition hover:bg-primary-dark"
          >
            Done / View All Students →
          </button>
        </div>
      </div>
    </>
  );
}
