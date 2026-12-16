"use client";

import { useEffect, useRef, useState } from "react";
import {
  Html5Qrcode,
  Html5QrcodeCameraScanConfig,
  Html5QrcodeSupportedFormats,
} from "html5-qrcode";
import { AlertCircle, Check, SwitchCamera } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { apiRequest } from "@/lib/api/api-client";
import { useLanguage } from "@/providers/LanguageProvider";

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

interface NotificationData {
  type: "success" | "error";
  studentName?: string;
  error?: QRErrorInfo;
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

export default function QRAttendance({ batchId }: QRAttendanceProps) {
  const { t } = useLanguage();
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const processingRef = useRef(false);
  const lastScannedRef = useRef<string>("");
  const notificationTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const [cameras, setCameras] = useState<string[]>([]);
  const [currentCameraIndex, setCurrentCameraIndex] = useState(0);
  const [isScanning, setIsScanning] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [qrBoxSize, setQrBoxSize] = useState(224);
  const [notification, setNotification] = useState<NotificationData | null>(
    null,
  );
  const [scanStatus, setScanStatus] = useState("Initializing camera...");

  // Initialize camera list
  useEffect(() => {
    Html5Qrcode.getCameras()
      .then((devices) => {
        if (devices && devices.length > 0) {
          const cameraIds = devices.map((device) => device.id);
          setCameras(cameraIds);
        }
      })
      .catch((err) => {
        console.error("Failed to get cameras:", err);
        setScanStatus("Camera access denied");
      });
  }, []);

  // Initialize and manage scanner
  useEffect(() => {
    if (cameras.length === 0) return;

    let scanner: Html5Qrcode | null = null;
    let cancelled = false;

    async function initializeScanner() {
      try {
        scanner = new Html5Qrcode("qr-reader", {
          formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
          verbose: false,
        });

        scannerRef.current = scanner;

        const config: Html5QrcodeCameraScanConfig = {
          fps: 20,
          qrbox: (viewfinderWidth, viewfinderHeight) => {
            const minEdge = Math.min(viewfinderWidth, viewfinderHeight);
            const size = Math.max(
              180,
              Math.min(264, Math.floor(minEdge * 0.68)),
            );
            setQrBoxSize((prev) => (prev === size ? prev : size));
            return { width: size, height: size };
          },
          aspectRatio: 1.0,
          disableFlip: false,
        };

        await scanner.start(
          cameras[currentCameraIndex],
          config,
          async (decodedText) => {
            // Duplicate scan prevention
            if (
              processingRef.current ||
              lastScannedRef.current === decodedText
            ) {
              return;
            }

            processingRef.current = true;
            setIsProcessing(true);
            lastScannedRef.current = decodedText;
            setScanStatus("Processing attendance...");

            // Clear any existing notification
            if (notificationTimeoutRef.current) {
              clearTimeout(notificationTimeoutRef.current);
            }
            setNotification(null);

            try {
              const response = await apiRequest<AttendanceResponse>(
                "/api/attendance/qr",
                {
                  method: "POST",
                  body: JSON.stringify({ batchId, qrToken: decodedText }),
                },
              );

              setNotification({
                type: "success",
                studentName: response.studentName,
              });
              setScanStatus("Ready to scan next student");

              // Auto-dismiss success notification after 3 seconds
              notificationTimeoutRef.current = setTimeout(() => {
                setNotification(null);
              }, 3000);
            } catch (error) {
              console.error("QR ATTENDANCE ERROR:", error);
              const errorInfo = getQRError(error);
              setNotification({
                type: "error",
                error: errorInfo,
              });
              setScanStatus("Ready to scan");

              // Auto-dismiss error notification after 4 seconds
              notificationTimeoutRef.current = setTimeout(() => {
                setNotification(null);
              }, 4000);
            } finally {
              // Reset processing state after a short cooldown (500ms)
              setTimeout(() => {
                processingRef.current = false;
                setIsProcessing(false);
                lastScannedRef.current = "";
              }, 500);
            }
          },
          () => {
            // Error callback - silent
          },
        );

        if (!cancelled) {
          setIsScanning(true);
          setScanStatus("Ready to scan");
        }
      } catch (err) {
        console.error("Scanner initialization error:", err);
        if (!cancelled) {
          setScanStatus("Failed to start camera");
        }
      }
    }

    initializeScanner();

    return () => {
      cancelled = true;

      if (scanner && scanner.isScanning) {
        scanner
          .stop()
          .then(() => {
            scanner?.clear();
          })
          .catch(() => {
            // Cleanup error - silent
          });
      }

      if (notificationTimeoutRef.current) {
        clearTimeout(notificationTimeoutRef.current);
      }
    };
  }, [batchId, cameras, currentCameraIndex]);

  async function switchCamera() {
    if (cameras.length <= 1) return;

    const scanner = scannerRef.current;
    if (!scanner) return;

    try {
      setIsScanning(false);
      setScanStatus("Switching camera...");

      if (scanner.isScanning) {
        await scanner.stop();
      }

      setCurrentCameraIndex((prev) => (prev + 1) % cameras.length);
    } catch (err) {
      console.error("Camera switch error:", err);
      setScanStatus("Failed to switch camera");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-text">
            {t.attendancePage.qrScannerTitle}
          </h2>
          <p className="mt-0.5 text-sm text-text-muted">
            {t.common.batch} {batchId} {t.attendancePage.qrBatchAttendance}
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-full bg-primary-light px-3 py-1.5">
          <span
            className={`h-2 w-2 rounded-full ${
              isProcessing
                ? "animate-pulse bg-amber-500"
                : isScanning
                  ? "bg-green-600"
                  : "bg-gray-400"
            }`}
          />
          <span className="text-xs font-medium text-primary">
            {isProcessing
              ? t.attendancePage.statusProcessing
              : isScanning
                ? t.attendancePage.statusActive
                : t.attendancePage.statusStarting}
          </span>
        </div>
      </div>

      {/* Notification - Above Scanner */}
      <AnimatePresence mode="wait">
        {notification && (
          <motion.div
            key={notification.type}
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.3 }}
          >
            {notification.type === "success" ? (
              <div
                role="status"
                className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-3 shadow-sm"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-700">
                  <Check size={18} strokeWidth={2.5} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-green-800">
                    {t.attendancePage.attendanceMarkedTitle}
                  </h3>
                  <p className="text-xs text-green-700">
                    {notification.studentName}
                  </p>
                </div>
              </div>
            ) : (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-3 shadow-sm"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600">
                  <AlertCircle size={17} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-red-800">
                    {notification.error?.title}
                  </h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-red-700">
                    {notification.error?.description}
                  </p>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Scanner Container */}
      <div className="relative overflow-hidden rounded-2xl border-2 border-primary/20 bg-black shadow-lg">
        {/* Hide html5-qrcode's default white corner borders inside #qr-shaded-region so only our green frame renders */}
        <div
          id="qr-reader"
          className="relative mx-auto min-h-[372px] w-full overflow-hidden sm:min-h-[400px] [&_#qr-shaded-region>div]:!hidden [&_video]:!h-full [&_video]:min-h-[372px] sm:[&_video]:min-h-[400px] [&_video]:!w-full [&_video]:!object-cover"
        />

        {/* Camera Switch Button - Spaced away from right edge and below scan frame */}
        {cameras.length > 1 && isScanning && (
          <motion.button
            type="button"
            onClick={switchCamera}
            whileTap={{ scale: 0.9 }}
            className="absolute bottom-3.5 right-[max(1.5rem,calc(env(safe-area-inset-right)+1.25rem))] z-20 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-primary shadow-lg backdrop-blur-sm transition hover:bg-white"
            aria-label="Switch camera"
          >
            <SwitchCamera size={20} strokeWidth={2} />
          </motion.button>
        )}

        {/* Single symmetrical green scanning frame corners */}
        {isScanning && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <div
              className="relative"
              style={{ width: `${qrBoxSize}px`, height: `${qrBoxSize}px` }}
            >
              <div className="absolute left-0 top-0 h-8 w-8 rounded-tl-sm border-l-4 border-t-4 border-primary" />
              <div className="absolute right-0 top-0 h-8 w-8 rounded-tr-sm border-r-4 border-t-4 border-primary" />
              <div className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-sm border-b-4 border-l-4 border-primary" />
              <div className="absolute bottom-0 right-0 h-8 w-8 rounded-br-sm border-b-4 border-r-4 border-primary" />
            </div>
          </div>
        )}
      </div>

      {/* Status Indicator */}
      <div
        aria-live="polite"
        className="flex items-center justify-center gap-2 rounded-lg bg-surface-muted px-4 py-3"
      >
        {isProcessing ? (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        ) : (
          <span
            className={`h-2 w-2 rounded-full ${
              isScanning ? "bg-green-600" : "bg-gray-400"
            }`}
          />
        )}
        <p className="text-xs font-medium text-text-muted">{scanStatus}</p>
      </div>
    </div>
  );
}
