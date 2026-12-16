"use client";

import { MapPin, Pencil, Phone, QrCode, User, X } from "lucide-react";
import type { Student } from "@/components/teacher/students/StudentScreen";
import StudentPhotoAvatar from "@/components/teacher/students/StudentPhotoAvatar";

interface StudentInfoModalProps {
  student: Student | null;
  onClose: () => void;
  onEdit: (student: Student) => void;
  onViewQR?: (student: Student) => void;
}

/** Modal displaying a student's circular profile photo and core information. */
export default function StudentInfoModal({
  student,
  onClose,
  onEdit,
  onViewQR,
}: StudentInfoModalProps) {
  if (!student) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="student-info-title"
        className="w-full max-w-md overflow-hidden rounded-2xl bg-surface shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between bg-primary px-5 py-4 text-white">
          <div>
            <h2 id="student-info-title" className="text-lg font-semibold">
              Student Information
            </h2>
            <p className="mt-0.5 text-xs text-primary-light">
              Roll #{student.rollNumber}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-full p-1.5 transition hover:bg-white/10"
          >
            <X size={20} />
          </button>
        </div>

        {/* Profile Body */}
        <div className="max-h-[78vh] space-y-5 overflow-y-auto p-5">
          <div className="flex flex-col items-center text-center">
            <StudentPhotoAvatar
              studentId={student.id}
              fullName={student.fullName}
              size="lg"
              className="border-4 border-primary-light shadow-sm"
            />

            <h3 className="mt-3.5 text-lg font-bold text-text-primary">
              {student.fullName}
            </h3>

            <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
              <span className="rounded-full bg-primary-light px-3 py-1 text-xs font-semibold text-primary-dark">
                Roll #{student.rollNumber}
              </span>
              <span className="rounded-full bg-surface-muted px-3 py-1 text-xs font-medium text-text-secondary">
                {student.gender === "BOY" ? "Boy" : "Girl"}
              </span>
            </div>
          </div>

          <div className="space-y-3 rounded-xl border border-border bg-background/60 p-4">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-light text-primary">
                <Phone size={15} />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-wide text-text-muted">
                  Parent WhatsApp / Contact
                </p>
                <p className="mt-0.5 text-sm font-semibold text-text-primary">
                  {student.parentWhatsApp}
                </p>
              </div>
            </div>

            <div className="border-t border-border/70 pt-3 flex items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-light text-primary">
                <User size={15} />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-wide text-text-muted">
                  Gender
                </p>
                <p className="mt-0.5 text-sm font-semibold text-text-primary">
                  {student.gender === "BOY" ? "Boy" : "Girl"}
                </p>
              </div>
            </div>

            <div className="border-t border-border/70 pt-3 flex items-start gap-3">
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-light text-primary">
                <MapPin size={15} />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-wide text-text-muted">
                  Address
                </p>
                <p className="mt-0.5 text-sm font-medium leading-relaxed text-text-primary">
                  {student.address}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            {student.qrToken && onViewQR && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onViewQR(student);
                }}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-surface py-2.5 text-sm font-semibold text-primary transition hover:bg-surface-muted"
              >
                <QrCode size={16} />
                QR Code
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(student);
              }}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
            >
              <Pencil size={15} />
              Edit
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
