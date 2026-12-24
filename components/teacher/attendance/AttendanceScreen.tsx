"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";

import { apiRequest, ApiError } from "@/lib/api/api-client";
import {
  getLocalIsoDate,
  isSundayIsoDate,
  SUNDAY_HOLIDAY_MESSAGE,
} from "@/components/ui/AttendanceDatePicker";
import { speakAttendanceConfirmation } from "@/lib/speech/attendanceVoice";
import { ListSkeleton, Skeleton } from "@/components/ui/Skeleton";
import Spinner from "@/components/ui/Spinner";
import { useToast } from "@/providers/ToastProvider";
import { useLanguage } from "@/providers/LanguageProvider";
import MarkAttendance from "@/components/teacher/attendance/MarkAttendance";
import ViewAttendance from "@/components/teacher/attendance/ViewAttendance";
import QRAttendance from "@/components/teacher/attendance/QRAttendance";

type AttendanceTab = "MARK" | "VIEW" | "QR";

interface AuthState {
  auth: {
    user: {
      fullName: string;
    } | null;
  };
}

export default function AttendanceScreen() {
  const searchParams = useSearchParams();
  const batchId = Number(searchParams.get("batchId"));

  const user = useSelector((state: AuthState) => state.auth.user);
  const { showToast } = useToast();
  const { t } = useLanguage();

  const [activeTab, setActiveTab] = useState<AttendanceTab>("MARK");
  const [teacherMarked, setTeacherMarked] = useState(false);
  const [highlightTeacherCard, setHighlightTeacherCard] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const teacherCardRef = useRef<HTMLDivElement | null>(null);
  const holiday = isSundayIsoDate(getLocalIsoDate());

  useEffect(() => {
    if (!batchId || Number.isNaN(batchId)) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;

    async function fetchTeacherAttendance() {
      setIsLoading(true);
      setError(null);
      setHighlightTeacherCard(false);

      try {
        const response = await apiRequest<boolean>(
          `/api/teacher-attendance/status?batchId=${batchId}`,
        );

        if (!cancelled) {
          setTeacherMarked(response);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof ApiError
              ? `${t.attendancePage.failedTeacherAttendanceCheck} (${err.status})`
              : t.attendancePage.failedTeacherAttendanceCheck,
          );
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    fetchTeacherAttendance();

    return () => {
      cancelled = true;
    };
  }, [batchId, t.attendancePage.failedTeacherAttendanceCheck]);

  async function handleTeacherAttendance() {
    if (holiday) {
      setError(SUNDAY_HOLIDAY_MESSAGE);
      showToast({
        variant: "error",
        title: t.attendancePage.legendHoliday,
        description: SUNDAY_HOLIDAY_MESSAGE,
      });
      return;
    }

    if (teacherMarked || isSubmitting) return;

    setIsSubmitting(true);
    setError(null);

    try {
      await apiRequest(`/api/teacher-attendance?batchId=${batchId}`, {
        method: "POST",
      });

      setTeacherMarked(true);
      setHighlightTeacherCard(false);
      showToast({
        variant: "success",
        title: t.attendancePage.yourAttendanceMarkedToastTitle,
        description: t.attendancePage.yourAttendanceMarkedToastDesc,
      });
      speakAttendanceConfirmation("TEACHER");
    } catch (err) {
      const message =
        err instanceof ApiError
          ? `${t.attendancePage.failedTeacherAttendanceTitle} (${err.status})`
          : t.attendancePage.failedTeacherAttendanceTitle;
      setError(message);
      showToast({
        variant: "error",
        title: t.attendancePage.failedTeacherAttendanceTitle,
        description: message,
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleRequireTeacherAttendance() {
    setHighlightTeacherCard(true);
    teacherCardRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
    showToast({
      variant: "info",
      title: t.attendancePage.qrTeacherFirstTitle,
      description: t.attendancePage.pleaseMarkYourAttendanceFirst,
    });
  }

  if (!batchId || Number.isNaN(batchId)) {
    return (
      <p className="rounded-xl border border-border bg-surface p-5 text-sm text-text-muted">
        {t.common.pleaseSelectBatchFirst}
      </p>
    );
  }

  const tabs: { label: string; value: AttendanceTab }[] = [
    { label: t.attendancePage.tabMark, value: "MARK" },
    { label: t.attendancePage.tabView, value: "VIEW" },
    { label: t.attendancePage.tabQr, value: "QR" },
  ];

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">{t.attendancePage.title}</h1>
        <p className="mt-1 text-sm text-text-muted">
          {t.attendancePage.teacherSubtitle}
        </p>
      </div>

      {/* Teacher attendance */}
      {holiday && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-medium text-amber-800">
          {SUNDAY_HOLIDAY_MESSAGE}
        </div>
      )}

      <div
        ref={teacherCardRef}
        aria-busy={isLoading || isSubmitting}
        className={`scroll-mt-24 flex items-center justify-between gap-3 rounded-xl p-4 transition-all duration-300 ${
          holiday || isLoading || teacherMarked
            ? "border border-border bg-surface"
            : highlightTeacherCard
              ? "border-2 border-primary bg-primary-light/85 shadow-md ring-4 ring-primary/25"
              : "border-2 border-primary/50 bg-primary-light/40 shadow-xs"
        }`}
      >
        <label
          htmlFor="teacher-attendance-checkbox"
          className={`min-w-0 flex-1 ${
            holiday || isLoading || isSubmitting || teacherMarked || !!error
              ? "cursor-default"
              : "cursor-pointer"
          }`}
        >
          <p className="text-sm font-semibold text-text-primary">
            {user?.fullName ?? t.common.teacherRole} {t.common.hazratSuffix},{" "}
            {t.attendancePage.markAttendancePrompt}
          </p>

          {isLoading ? (
            <div className="mt-1.5 flex items-center gap-2">
              <Skeleton className="h-3.5 w-44" />
            </div>
          ) : (
            <p
              className={`mt-1 text-xs ${
                holiday
                  ? "font-medium text-amber-700"
                  : teacherMarked
                    ? "font-medium text-primary"
                    : "font-medium text-primary-dark"
              }`}
            >
              {holiday
                ? SUNDAY_HOLIDAY_MESSAGE
                : isSubmitting
                  ? t.attendancePage.markingAttendance
                  : teacherMarked
                    ? t.attendancePage.markedPresent
                    : t.attendancePage.markBeforeStudents}
            </p>
          )}
        </label>

        {isSubmitting ? (
          <Spinner size="sm" className="shrink-0 text-primary" />
        ) : (
          <input
            id="teacher-attendance-checkbox"
            type="checkbox"
            checked={teacherMarked}
            disabled={
              holiday || isLoading || isSubmitting || teacherMarked || !!error
            }
            onChange={handleTeacherAttendance}
            className="h-5 w-5 shrink-0 cursor-pointer accent-primary disabled:cursor-not-allowed"
            aria-label={t.attendancePage.markAttendanceCta}
          />
        )}
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>
      )}

      <div className="grid grid-cols-3 rounded-xl bg-surface-muted p-1">
        {tabs.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setActiveTab(tab.value)}
            className={`rounded-lg px-1 py-3 text-xs font-medium transition sm:text-sm ${
              activeTab === tab.value
                ? "bg-primary text-white shadow-sm"
                : "text-text-muted"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "VIEW" && <ViewAttendance batchId={batchId} />}

      {activeTab === "MARK" && (
        <MarkAttendance
          batchId={batchId}
          teacherMarked={teacherMarked}
          checkingTeacherAttendance={isLoading}
          onRequireTeacherAttendance={handleRequireTeacherAttendance}
        />
      )}

      {activeTab === "QR" &&
        (isLoading ? (
          <ListSkeleton
            count={2}
            variant="compact"
            label={t.common.loading}
          />
        ) : teacherMarked ? (
          <QRAttendance batchId={batchId} />
        ) : (
          <p className="rounded-xl border border-border bg-surface p-5 text-center text-sm text-text-muted">
            {t.attendancePage.markFirstForQr}
          </p>
        ))}
    </section>
  );
}
