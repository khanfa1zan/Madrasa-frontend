"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";

import { apiRequest, ApiError } from "@/lib/api/api-client";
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
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!batchId || Number.isNaN(batchId)) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;

    async function fetchTeacherAttendance() {
      setIsLoading(true);
      setError(null);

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
              ? `Unable to load teacher attendance (${err.status}).`
              : "Unable to connect to the server.",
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
  }, [batchId]);

  async function handleTeacherAttendance() {
    if (teacherMarked || isSubmitting) return;

    setIsSubmitting(true);
    setError(null);

    try {
      await apiRequest(`/api/teacher-attendance?batchId=${batchId}`, {
        method: "POST",
      });

      setTeacherMarked(true);
      showToast({
        variant: "success",
        title: "Teacher attendance marked",
        description: "You are marked PRESENT for this batch.",
      });
    } catch (err) {
      const message =
        err instanceof ApiError
          ? `Unable to mark attendance (${err.status}).`
          : "Unable to connect to the server.";
      setError(message);
      showToast({
        variant: "error",
        title: "Failed to mark attendance",
        description: message,
      });
    } finally {
      setIsSubmitting(false);
    }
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
      <div
        aria-busy={isLoading || isSubmitting}
        className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4"
      >
        <div>
          <p className="text-sm font-semibold">
            {user?.fullName ?? t.common.teacherRole} {t.common.hazratSuffix},{" "}
            {t.attendancePage.markAttendancePrompt}
          </p>

          {isLoading ? (
            <div className="mt-1.5 flex items-center gap-2">
              <Skeleton className="h-3.5 w-44" />
            </div>
          ) : (
            <p className="mt-1 text-xs text-text-muted">
              {isSubmitting
                ? t.attendancePage.markingAttendance
                : teacherMarked
                  ? t.attendancePage.markedPresent
                  : t.attendancePage.markBeforeStudents}
            </p>
          )}
        </div>

        {isSubmitting ? (
          <Spinner size="sm" className="shrink-0 text-primary" />
        ) : (
          <input
            type="checkbox"
            checked={teacherMarked}
            disabled={isLoading || isSubmitting || teacherMarked || !!error}
            onChange={handleTeacherAttendance}
            className="h-5 w-5 shrink-0 accent-primary disabled:cursor-not-allowed"
            aria-label="Mark teacher attendance"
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

      {activeTab === "MARK" && <MarkAttendance batchId={batchId} />}

      {activeTab === "QR" &&
        (isLoading ? (
          <ListSkeleton
            count={2}
            variant="compact"
            label="Checking teacher attendance..."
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
