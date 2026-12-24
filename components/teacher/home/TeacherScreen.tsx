"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Clock } from "lucide-react";
import { apiRequest, ApiError } from "@/lib/api/api-client";
import { DashboardSkeleton, LoadingReveal } from "@/components/ui/Skeleton";
import { useAppSelector } from "@/lib/store/hooks";
import { useLanguage } from "@/providers/LanguageProvider";

interface Batch {
  id: number;
  batchName: string;
  startTime: string;
  endTime: string;
  active: boolean;
}

function formatTime(time: string, locale: string): string {
  const [hours, minutes] = time.split(":").map(Number);

  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString(locale, {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export default function TeacherScreen() {
  const { language, t } = useLanguage();
  const locale = language === "ur" ? "ur-PK" : "en-IN";
  const [batches, setBatches] = useState<Batch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const user = useAppSelector((state) => state.auth.user);

  useEffect(() => {
    let active = true;

    async function fetchBatches() {
      try {
        const response = await apiRequest<Batch[]>("/api/batches/my");
        if (!active) return;
        setBatches(response);
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiError) {
          setError(`${t.teacherHome.failedToLoadAssignedBatches} (${err.status})`);
        } else {
          setError(t.teacherHome.connectionError);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void fetchBatches();

    return () => {
      active = false;
    };
  }, [
    t.teacherHome.connectionError,
    t.teacherHome.failedToLoadAssignedBatches,
  ]);

  const rawName = user?.fullName?.trim() || "";
  const greetingName = rawName
    ? rawName.endsWith(t.common.hazratSuffix) ||
      rawName.endsWith("Hazrat") ||
      rawName.endsWith("Teacher")
      ? rawName
      : `${rawName} ${t.common.hazratSuffix}`
    : t.common.teacherRole;

  if (isLoading) {
    return <DashboardSkeleton variant="teacherHome" />;
  }

  return (
    <LoadingReveal>
      <section className="space-y-4">
        <div className="rounded-xl border border-border bg-surface-muted px-4 py-3.5 text-start">
          <h2 className="text-lg font-bold leading-relaxed text-primary">
            {t.teacherHome.greetingPrefix} {greetingName}
          </h2>
          <p className="mt-1 text-sm text-text-secondary">
            <span className="font-semibold tabular-nums">{batches.length}</span>{" "}
            {batches.length === 1
              ? t.teacherHome.singleAssignedBatch
              : t.teacherHome.assignedBatchesCount}
          </p>
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 p-4 text-start text-sm text-red-600">
            {error}
          </p>
        )}

        {!error && batches.length === 0 && (
          <p className="rounded-lg border border-border bg-surface p-6 text-center text-sm text-text-secondary">
            {t.common.noAssignedBatchesFound}
          </p>
        )}

        {!error && batches.length > 0 && (
          <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2">
            {batches.map((batch) => (
              <Link
                key={batch.id}
                href={`/teacher/attendance?batchId=${batch.id}`}
                className="flex min-w-0 flex-col justify-between rounded-xl border border-border bg-surface p-3.5 text-start shadow-sm transition hover:border-primary/40 hover:shadow-md"
              >
                <div className="min-w-0">
                  <h3 className="truncate text-base font-bold leading-snug text-text-primary">
                    {batch.batchName}
                  </h3>

                  <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-text-secondary">
                    <Clock size={13} className="shrink-0 text-primary" />
                    <span dir="ltr" className="truncate">
                      {formatTime(batch.startTime, locale)} –{" "}
                      {formatTime(batch.endTime, locale)}
                    </span>
                  </p>
                </div>

                <div className="mt-3 flex items-center justify-start border-t border-border pt-2.5">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-primary">
                    <span>{t.teacherHome.open}</span>
                    <ArrowRight
                      size={14}
                      className="shrink-0 rtl:rotate-180"
                    />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </LoadingReveal>
  );
}
