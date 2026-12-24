"use client";

import { useEffect, useRef, useState } from "react";
import {
  Html5Qrcode,
  Html5QrcodeCameraScanConfig,
  Html5QrcodeSupportedFormats,
} from "html5-qrcode";
import { AlertCircle, Check, SwitchCamera, Pencil } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { apiRequest } from "@/lib/api/api-client";
import {
  getLocalIsoDate,
  isSundayIsoDate,
  SUNDAY_HOLIDAY_MESSAGE,
} from "@/components/ui/AttendanceDatePicker";
import { useLanguage } from "@/providers/LanguageProvider";
import { useToast } from "@/providers/ToastProvider";

interface QRAttendanceProps {
  batchId: number;
  batchName?: string;
  onEditAttendance?: () => void;
}

interface BatchDetailsResponse {
  id: number;
  batchName: string;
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

function findBackCameraIndex(
  devices: Array<{ id: string; label: string }>,
): number {
  return devices.findIndex(
    (device) =>
      /back|rear|environment|world/i.test(device.label) &&
      !/front|user|selfie/i.test(device.label),
  );
}

type CameraTarget =
  | { mode: "auto-back" }
  | { mode: "device"; deviceId: string };

export default function QRAttendance({ batchId, batchName }: QRAttendanceProps) {
  const { t } = useLanguage();
  const { showToast } = useToast();
  const [fetchedBatchName, setFetchedBatchName] = useState("");
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const processingRef = useRef(false);
  const lastScannedRef = useRef<string>("");
  const notificationTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const cooldownTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [cameras, setCameras] = useState<string[]>([]);
  const [currentCameraIndex, setCurrentCameraIndex] = useState(0);
  const [cameraTarget, setCameraTarget] = useState<CameraTarget>({
    mode: "auto-back",
  });
  const [isScanning, setIsScanning] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [notification, setNotification] = useState<NotificationData | null>(
    null,
  );
  const [scanStatus, setScanStatus] = useState("Initializing camera...");
  const holiday = isSundayIsoDate(getLocalIsoDate());
  const resolvedBatchName = batchName || fetchedBatchName;

  useEffect(() => {
    if (batchName || !batchId) return;
    let active = true;
    apiRequest<BatchDetailsResponse>(`/api/batches/${batchId}`)
      .then((batch) => {
        if (active && batch?.batchName) setFetchedBatchName(batch.batchName);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [batchId, batchName]);

  // Initialize and manage scanner, defaulting to the rear/back camera.
  useEffect(() => {
    if (holiday) return;
    let scanner: Html5Qrcode | null = null;
    let cancelled = false;

    const config: Html5QrcodeCameraScanConfig = {
      fps: 20,
      qrbox: { width: 280, height: 280 },
      aspectRatio: 1.0,
      disableFlip: false,
    };

    const handleDecode = async (decodedText: string) => {
      if (processingRef.current || lastScannedRef.current === decodedText) {
        return;
      }

      processingRef.current = true;
      setIsProcessing(true);
      lastScannedRef.current = decodedText;
      setScanStatus("Processing attendance...");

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

        if (cancelled) return;

        setNotification({
          type: "success",
          studentName: response.studentName,
        });
        setScanStatus("Ready to scan next student");

        notificationTimeoutRef.current = setTimeout(() => {
          setNotification(null);
        }, 3000);
      } catch (error) {
        if (cancelled) return;

        console.error("QR ATTENDANCE ERROR:", error);
        const errorInfo = getQRError(error);
        setNotification({
          type: "error",
          error: errorInfo,
        });
        setScanStatus("Ready to scan");

        notificationTimeoutRef.current = setTimeout(() => {
          setNotification(null);
        }, 4000);
      } finally {
        if (!cancelled) {
          setIsProcessing(false);
        }
        cooldownTimeoutRef.current = setTimeout(() => {
          processingRef.current = false;
          lastScannedRef.current = "";
        }, 500);
      }
    };

    async function initializeScanner() {
      try {
        scanner = new Html5Qrcode("qr-reader", {
          formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
          verbose: false,
        });

        scannerRef.current = scanner;

        if (cameraTarget.mode === "device") {
          await scanner.start(
            cameraTarget.deviceId,
            config,
            handleDecode,
            () => {},
          );
        } else {
          const initialDevices = await Html5Qrcode.getCameras().catch(
            () => [],
          );

          if (cancelled) return;

          const backIndex = findBackCameraIndex(initialDevices);

          if (backIndex !== -1) {
            setCameras(initialDevices.map((device) => device.id));
            setCurrentCameraIndex(backIndex);

            await scanner.start(
              initialDevices[backIndex].id,
              config,
              handleDecode,
              () => {},
            );
          } else {
            try {
              await scanner.start(
                { facingMode: "environment" },
                config,
                handleDecode,
                () => {},
              );
            } catch (envError) {
              if (initialDevices.length > 0) {
                await scanner.start(
                  initialDevices[0].id,
                  config,
                  handleDecode,
                  () => {},
                );
              } else {
                throw envError;
              }
            }

            if (cancelled) return;

            const refreshedDevices = await Html5Qrcode.getCameras().catch(
              () => initialDevices,
            );

            if (!cancelled && refreshedDevices.length > 0) {
              const ids = refreshedDevices.map((device) => device.id);
              setCameras(ids);

              let activeId: string | undefined;
              try {
                activeId = scanner.getRunningTrackSettings().deviceId;
              } catch {
                activeId = undefined;
              }

              const activeIndex = activeId ? ids.indexOf(activeId) : -1;
              const fallbackBackIndex = findBackCameraIndex(refreshedDevices);
              setCurrentCameraIndex(
                activeIndex !== -1
                  ? activeIndex
                  : fallbackBackIndex !== -1
                    ? fallbackBackIndex
                    : 0,
              );
            }
          }
        }

        if (cancelled) {
          if (scanner.isScanning) {
            await scanner.stop().catch(() => {});
          }
          scanner.clear();
          return;
        }

        setIsScanning(true);
        setScanStatus("Ready to scan");
      } catch (err) {
        console.error("Scanner initialization error:", err);
        if (!cancelled) {
          setScanStatus("Failed to start camera");
        }
      }
    }

    void initializeScanner();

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

      if (cooldownTimeoutRef.current) {
        clearTimeout(cooldownTimeoutRef.current);
      }
    };
  }, [batchId, cameraTarget, holiday]);

  async function switchCamera() {
    if (cameras.length <= 1) return;

    const scanner = scannerRef.current;
    if (!scanner) return;

    try {
      setIsScanning(false);
      setScanStatus("Switching camera...");

      if (scanner.isScanning) {
        await scanner.stop();
        scanner.clear();
      }

      const nextIndex = (currentCameraIndex + 1) % cameras.length;
      setCurrentCameraIndex(nextIndex);
      setCameraTarget({ mode: "device", deviceId: cameras[nextIndex] });
    } catch (err) {
      console.error("Camera switch error:", err);
      setScanStatus("Failed to switch camera");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-text">QR Attendance Scanner</h2>
          <p className="mt-0.5 text-sm text-text-muted">
            {resolvedBatchName
              ? `${resolvedBatchName} · Scan student QR code`
              : "Scan student QR code"}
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
              ? "Processing"
              : isScanning
                ? "Active"
                : "Starting..."}
          </span>
        </div>
      </div>

      {/* Sunday Holiday */}
      {holiday ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium text-amber-800">
          {SUNDAY_HOLIDAY_MESSAGE}
        </div>
      ) : (
        <>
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
                        Attendance Marked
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
          <div className="relative overflow-hidden rounded-2xl border-2 border-primary/20 bg-black shadow-lg md:mx-auto md:w-full md:max-w-[440px]">
            {/* Hide html5-qrcode's default white corner borders inside #qr-shaded-region so only our green frame renders */}
            <div
              id="qr-reader"
              className="relative mx-auto min-h-[372px] w-full overflow-hidden sm:min-h-[400px] md:h-[400px] md:min-h-[400px] [&_#qr-shaded-region>div]:!hidden [&_video]:!h-full [&_video]:min-h-[372px] sm:[&_video]:min-h-[400px] md:[&_video]:!h-[400px] md:[&_video]:min-h-[400px] [&_video]:!w-full [&_video]:!object-cover"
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
                <div className="relative h-[240px] w-[240px] sm:h-[260px] sm:w-[260px]">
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
            className="flex items-center justify-center gap-2 rounded-lg bg-surface-muted px-4 py-3 md:mx-auto md:w-full md:max-w-[440px]"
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
        </>
      )}

      {/* Edit Attendance Option */}
      <div className="rounded-xl border border-primary/20 bg-primary-light/30 p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-text">
              {t.attendancePage.editAttendance}
            </p>
            <p className="mt-1 text-xs text-text-muted">
              {t.attendancePage.editAttendanceDesc}
            </p>
          </div>
          <button
            onClick={() => {
              showToast({
                variant: "info",
                title: t.attendancePage.editAttendanceTitle,
                description: "Switch to Mark or View tab to edit attendance",
              });
            }}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
          >
            <Pencil size={16} />
            {t.common.edit}
          </button>
        </div>
      </div>
    </div>
  );
}
