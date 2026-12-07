"use client";

import { useEffect, useRef, useState } from "react";
import { Html5QrcodeScanner, Html5QrcodeSupportedFormats } from "html5-qrcode";
import { apiRequest } from "@/lib/api/api-client";

interface QRAttendanceProps {
  batchId: number;
}

interface AttendanceResponse {
  id: number;
  studentId: number;
  studentName: string;
  gender: "BOY" | "GIRL";
  batchId: number;
  attendanceDate: string;
  status: "PRESENT" | "ABSENT";
  uniformIssues: string[];
  markedVia: "MANUAL" | "QR";
  markedAt: string;
}

interface QRErrorInfo {
  title: string;
  description: string;
}

function getQRError(error: unknown): QRErrorInfo {
  const message = error instanceof Error ? error.message.toLowerCase() : "";

  if (message.includes("already marked")) {
    return {
      title: "Attendance Already Recorded",
      description:
        "This student's attendance has already been marked today. No duplicate entry was created.",
    };
  }

  if (message.includes("invalid qr code")) {
    return {
      title: "Invalid QR Code",
      description:
        "This QR code is not valid. Please scan the student's original QR code.",
    };
  }

  if (message.includes("student is inactive")) {
    return {
      title: "Student Is Inactive",
      description:
        "Attendance cannot be recorded because this student is currently inactive.",
    };
  }

  if (message.includes("does not belong to selected batch")) {
    return {
      title: "Wrong Batch",
      description:
        "This student does not belong to the currently selected batch. Please select the correct batch.",
    };
  }

  if (
    message.includes("unauthorized") ||
    message.includes("unauthenticated") ||
    message.includes("401")
  ) {
    return {
      title: "Session Expired",
      description: "Your session has expired. Please log in again.",
    };
  }

  if (message.includes("failed to fetch") || message.includes("network")) {
    return {
      title: "Connection Problem",
      description:
        "Unable to connect to the server. Check your internet connection and try again.",
    };
  }

  return {
    title: "Attendance Could Not Be Marked",
    description:
      "Something went wrong while recording attendance. Please try again.",
  };
}

let scannerCleanupPromise: Promise<void> = Promise.resolve();

export default function QRAttendance({ batchId }: QRAttendanceProps) {
  const processingRef = useRef(false);
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);

  const [attendance, setAttendance] = useState<AttendanceResponse | null>(null);

  const [errorInfo, setErrorInfo] = useState<QRErrorInfo | null>(null);
  const [processing, setProcessing] = useState(false);
  const [scanStatus, setScanStatus] = useState("Looking for QR code...");

  useEffect(() => {
    let scanner: Html5QrcodeScanner | null = null;
    let cancelled = false;

    async function initializeScanner() {
      // Wait until the previous scanner is completely removed.
      await scannerCleanupPromise;

      if (cancelled) return;

      scanner = new Html5QrcodeScanner(
        "qr-reader",
        {
          fps: 20,
          qrbox: { width: 300, height: 300 },
          aspectRatio: 1,
          disableFlip: false,
          rememberLastUsedCamera: true,
          formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
          showTorchButtonIfSupported: true,
        },
        false,
      );

      scannerRef.current = scanner;

      scanner.render(
        async (decodedText) => {
          if (processingRef.current) return;

          processingRef.current = true;
          setProcessing(true);
          setErrorInfo(null);
          setAttendance(null);
          setScanStatus("QR detected! Processing attendance...");

          try {
            const response = await apiRequest<AttendanceResponse>(
              "/api/attendance/qr",
              {
                method: "POST",
                body: JSON.stringify({ batchId, qrToken: decodedText }),
              },
            );

            setAttendance(response);
            setScanStatus("Attendance successfully recorded.");
          } catch (error) {
            console.log("QR ATTENDANCE ERROR:", error);
            setErrorInfo(getQRError(error));
            setScanStatus("Attendance could not be recorded.");
          } finally {
            setProcessing(false);
          }
        },
        () => {},
      );
    }

    initializeScanner();

    return () => {
      cancelled = true;

      if (scanner) {
        if (scannerRef.current === scanner) {
          scannerRef.current = null;
        }

        scannerCleanupPromise = scanner.clear().catch(() => {});
      }
    };
  }, [batchId]);

  function scanNext() {
    processingRef.current = false;
    setAttendance(null);
    setErrorInfo(null);
    setScanStatus("Looking for QR code...");
  }

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-surface p-3 sm:p-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-text">QR Attendance</h2>
          <p className="mt-1 text-xs text-text-muted">Scan student QR code</p>
        </div>

        <div className="flex items-center gap-2 rounded-full bg-green-50 px-3 py-1.5">
          <span
            className={`h-2 w-2 rounded-full ${
              processing ? "animate-pulse bg-amber-500" : "bg-green-600"
            }`}
          />
          <span className="text-xs font-medium text-green-800">
            {processing ? "Processing" : "Scanner"}
          </span>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-white p-2">
        <div
          id="qr-reader"
          className="mx-auto w-full max-w-md overflow-hidden rounded-lg"
        />
      </div>

      {!attendance && !errorInfo && (
        <div
          aria-live="polite"
          className="flex items-center justify-center gap-2 rounded-lg bg-surface-muted px-3 py-3"
        >
          {processing ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          ) : (
            <span className="h-2 w-2 rounded-full bg-green-600" />
          )}
          <p className="text-xs font-medium text-text-muted">{scanStatus}</p>
        </div>
      )}

      {attendance && (
        <div
          role="status"
          className="rounded-xl border border-green-200 bg-green-50 p-4"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 text-xl font-bold text-green-700">
              ✓
            </div>
            <div>
              <h3 className="text-sm font-bold text-green-800">
                Attendance Marked
              </h3>
              <p className="text-xs text-green-700">{attendance.studentName}</p>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-green-200 pt-3 text-xs">
            <span className="text-green-800">
              Student ID: {attendance.studentId}
            </span>
            <span className="font-semibold text-green-800">
              {attendance.status}
            </span>
          </div>
        </div>
      )}

      {errorInfo && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-3"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-100 font-bold text-red-600">
            !
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-red-800">
              {errorInfo.title}
            </h3>
            <p className="mt-1 text-xs leading-5 text-red-700">
              {errorInfo.description}
            </p>
          </div>
        </div>
      )}

      {(attendance || errorInfo) && (
        <button
          type="button"
          onClick={scanNext}
          disabled={processing}
          className="w-full rounded-xl bg-primary py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
        >
          Scan Next Student
        </button>
      )}
    </div>
  );
}
