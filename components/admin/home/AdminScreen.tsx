"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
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

export default function AdminScreen() {
  const { t, language } = useLanguage();
  const locale = language === "ur" ? "ur-PK" : "en-IN";
  const [batches, setBatches] = useState<Batch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const user = useAppSelector((state) => state.auth.user);

  useEffect(() => {
    async function fetchBatches() {
      try {
        const response = await apiRequest<Batch[]>("/api/batches/active");
        setBatches(response);
      } catch (err) {
        if (err instanceof ApiError) {
          setError(`${t.teacherHome.failedToLoadAssignedBatches} (${err.status})`);
        } else {
          setError(t.teacherHome.connectionError);
        }
      } finally {
        setIsLoading(false);
      }
    }
    fetchBatches();
  }, [t.teacherHome.connectionError, t.teacherHome.failedToLoadAssignedBatches]);

  const greeting = language === "ur" ? "السلام علیکم" : "Assalamu Alaikum";
  const adminLabel = language === "ur" ? "ایڈمن" : "Admin";

  if (isLoading) {
    return <DashboardSkeleton variant="teacherHome" />;
  }

  return (
    <LoadingReveal>
      <section className="space-y-4">
        <div className="rounded-lg border border-border bg-surface-muted px-3 py-3">
          <h2 className="text-lg font-bold text-primary">
            {greeting}, {user?.fullName || adminLabel}
          </h2>
          <p className="mt-1 text-sm text-text-secondary">
            {batches.length} active {batches.length === 1 ? "batch" : "batches"}
          </p>
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 p-4 text-sm text-red-600">
            {error}
          </p>
        )}

        {!error && batches.length === 0 && (
          <p className="rounded-lg border border-border bg-surface p-4 text-center text-sm text-text-secondary">
            {t.common.noActiveBatchesFound}
          </p>
        )}

        {!error && batches.length > 0 && (
          <>
            <h3 className="text-sm font-semibold text-text-secondary">
              {language === "ur" ? "فعال بیچز" : "Active Batches"}
            </h3>
            <div className="grid grid-cols-2 gap-3">
              {batches.map((batch) => (
                <Link
                  key={batch.id}
                  href={`/admin/attendance?batchId=${batch.id}`}
                  className="flex flex-col justify-between rounded-lg border border-border bg-surface p-3 shadow-sm transition hover:shadow-md"
                >
                  <div>
                    <h3 className="text-base font-bold">{batch.batchName}</h3>
                    <p dir="ltr" className="mt-1 w-fit text-xs font-semibold text-text-secondary">
                      {formatTime(batch.startTime, locale)} – {formatTime(batch.endTime, locale)}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-border pt-2">
                    <div className="flex gap-1">
                      <Link
                        href={`/admin/students?batchId=${batch.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="rounded px-1.5 py-1 text-[10px] font-semibold text-primary hover:bg-primary/10"
                      >
                        {language === "ur" ? "طلبہ" : "Students"}
                      </Link>
                      <Link
                        href={`/admin/fees?batchId=${batch.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="rounded px-1.5 py-1 text-[10px] font-semibold text-primary hover:bg-primary/10"
                      >
                        {language === "ur" ? "فیس" : "Fees"}
                      </Link>
                    </div>
                    <span className="text-xs font-bold text-primary">
                      {language === "ur" ? "کھولیں" : "Open"}{" "}
                      <span className="inline-block rtl:rotate-180">→</span>
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}
      </section>
    </LoadingReveal>
  );
}
