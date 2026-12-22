"use client";

import { useLanguage } from "@/providers/LanguageProvider";

interface AdminStudentQRModalProps {
  studentName: string;
  rollNumber: string;
  qrToken: string;
  onClose: () => void;
}

export default function AdminStudentQRModal({
  studentName,
  rollNumber,
  qrToken,
  onClose,
}: AdminStudentQRModalProps) {
  const { t, language } = useLanguage();

  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(qrToken)}`;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xs rounded-2xl bg-surface p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">
            {t.studentsPage.qrModalTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-xl text-text-muted"
            aria-label={t.common.close}
          >
            ×
          </button>
        </div>

        <div className="mt-4 space-y-3 text-center">
          <p className="font-semibold">{studentName}</p>
          <p className="text-sm text-text-muted">{rollNumber}</p>

          {qrToken ? (
            <div className="flex justify-center rounded-xl bg-white p-4">
              <img
                src={qrUrl}
                alt={`QR code for ${studentName}`}
                width={200}
                height={200}
                className="rounded-lg"
              />
            </div>
          ) : (
            <p className="rounded-xl bg-surface-muted p-6 text-sm text-text-muted">
              {t.studentsPage.qrUnavailableMsg}
            </p>
          )}

          <p className="text-xs text-text-muted">
            {t.studentsPage.studentAttendanceQr}
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-xl bg-primary py-3 text-sm font-semibold text-white"
        >
          {t.common.close}
        </button>
      </div>
    </div>
  );
}
