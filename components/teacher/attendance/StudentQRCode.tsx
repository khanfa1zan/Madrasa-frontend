"use client";

import { QRCodeSVG } from "qrcode.react";
import { useLanguage } from "@/providers/LanguageProvider";

interface StudentQRCodeProps {
  qrToken: string;
  studentName: string;
}

export default function StudentQRCode({
  qrToken,
  studentName,
}: StudentQRCodeProps) {
  const { t } = useLanguage();

  if (!qrToken) {
    return (
      <p className="text-sm text-red-600">{t.studentsPage.qrUnavailableMsg}</p>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-white p-5">
      <QRCodeSVG value={qrToken} size={260} level="M" includeMargin />

      <p className="text-sm font-semibold text-gray-900">{studentName}</p>

      <p className="text-xs text-gray-500">
        {t.studentsPage.studentAttendanceQr}
      </p>
    </div>
  );
}
