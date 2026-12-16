
"use client";

import type { Student } from "@/components/teacher/students/StudentScreen";
import StudentPhotoAvatar from "@/components/teacher/students/StudentPhotoAvatar";
import { useLanguage } from "@/providers/LanguageProvider";

interface StudentSuccessModalProps {
  student: Student;
  onClose: () => void;
}

export default function StudentSuccessModal({
  student,
  onClose,
}: StudentSuccessModalProps) {
  const { t } = useLanguage();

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
              {t.studentsPage.addedSuccessTitle}
            </h2>

            <p className="mt-2 text-sm text-text-muted">
              {student.fullName} {t.studentsPage.addedSuccessDesc}
            </p>
          </div>

          <div className="space-y-4 rounded-xl bg-surface-muted p-4">
            <div className="flex items-center gap-3">
              <StudentPhotoAvatar
                studentId={student.id}
                fullName={student.fullName}
                size="md"
              />

              <div>
                <p className="font-semibold">{student.fullName}</p>
                <p className="text-xs text-text-muted">
                  {t.studentsPage.newAdmission}
                </p>
              </div>
            </div>

            <div className="space-y-3 border-t border-border pt-3 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-text-muted">
                  {t.common.rollShort}
                </span>
                <span className="font-semibold">{student.rollNumber}</span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-text-muted">
                  {t.studentsPage.guardianPhone}
                </span>
                <span dir="ltr" className="font-semibold">
                  {student.parentWhatsApp}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-text-muted">
                  {t.studentsPage.gender}
                </span>
                <span className="font-semibold">
                  {student.gender === "BOY" ? t.common.boy : t.common.girl}
                </span>
              </div>

              <div className="flex justify-between gap-3">
                <span className="text-text-muted">
                  {t.studentsPage.addressLabel}
                </span>
                <span className="max-w-[60%] text-end font-semibold">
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
            {t.studentsPage.doneViewAll}
          </button>
        </div>
      </div>
    </>
  );
}
