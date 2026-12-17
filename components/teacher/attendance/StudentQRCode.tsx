"use client";

import { QRCodeSVG } from "qrcode.react";

interface StudentQRCodeProps {
  qrToken: string;
  studentName: string;
}

export default function StudentQRCode({
  qrToken,
  studentName,
}: StudentQRCodeProps) {
  if (!qrToken) {
    return (
      <p className="text-sm text-red-600">QR code is unavailable for this student.</p>
    );
  }

  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-white p-5">
      <QRCodeSVG value={qrToken} size={260} level="M" includeMargin />

      <p className="text-sm font-semibold text-gray-900">{studentName}</p>

      <p className="text-xs text-gray-500">Student Attendance QR Code</p>
    </div>
  );
}
