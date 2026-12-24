"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest, ApiError } from "@/lib/api/api-client";
import { DashboardSkeleton, LoadingReveal } from "@/components/ui/Skeleton";
import { useLanguage } from "@/providers/LanguageProvider";

interface Batch {
  id: number;
  batchName: string;
  startTime: string;
  endTime: string;
  active: boolean;
  createdAt?: string | null;
}

function compareBatchesLatestFirst(a: Batch, b: Batch): number {
  const aTime = a.createdAt ? Date.parse(a.createdAt) : NaN;
  const bTime = b.createdAt ? Date.parse(b.createdAt) : NaN;
  if (Number.isFinite(aTime) && Number.isFinite(bTime) && bTime !== aTime) {
    return bTime - aTime;
  }
  return b.id - a.id;
}

function formatTime(time: string): string {
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export default function AdminBatchesScreen() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { t, language } = useLanguage();

  useEffect(() => {
    async function fetchBatches() {
      try {
        const response = await apiRequest<Batch[]>("/api/batches/active");
        setBatches([...response].sort(compareBatchesLatestFirst));
      } catch (err) {
        if (err instanceof ApiError) {
          setError(`Failed to load batches (${err.status}).`);
        } else {
          setError("Unable to connect to the server.");
        }
      } finally {
        setIsLoading(false);
      }
    }
    fetchBatches();
  }, []);

  if (isLoading) {
    return <DashboardSkeleton variant="batches" />;
  }

  return (
    <LoadingReveal>
      <section className="space-y-5">
        <div>
          <h1 className="text-2xl font-semibold">
            {language === "ur" ? "بیچز" : "Batches"}
          </h1>
          <p className="mt-1 text-sm text-text-muted">
            {language === "ur"
              ? "تمام فعال بیچز"
              : "All active batches"}
          </p>
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 p-4 text-sm text-red-600">
            {error}
          </p>
        )}

        {!error && batches.length === 0 && (
          <p className="rounded-lg border border-border bg-surface p-6 text-center text-sm text-text-secondary">
            {t.common.noActiveBatchesFound}
          </p>
        )}

        {!error && batches.length > 0 && (
          <div className="space-y-3">
            {batches.map((batch) => (
              <div
                key={batch.id}
                className="rounded-xl border border-border bg-surface p-4 shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold">{batch.batchName}</h3>
                    <p className="mt-1 text-sm text-text-secondary">
                      {formatTime(batch.startTime)} – {formatTime(batch.endTime)}
                    </p>
                    <span className="mt-2 inline-flex rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-800">
                      {language === "ur" ? "فعال" : "Active"}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
                  <Link
                    href={`/admin/students?batchId=${batch.id}`}
                    className="flex-1 rounded-lg border border-primary bg-primary/5 py-2 text-center text-xs font-semibold text-primary transition hover:bg-primary hover:text-white"
                  >
                    {language === "ur" ? "طلبہ" : "Students"}
                  </Link>
                  <Link
                    href={`/admin/attendance?batchId=${batch.id}`}
                    className="flex-1 rounded-lg border border-primary bg-primary/5 py-2 text-center text-xs font-semibold text-primary transition hover:bg-primary hover:text-white"
                  >
                    {language === "ur" ? "حاضری" : "Attendance"}
                  </Link>
                  <Link
                    href={`/admin/fees?batchId=${batch.id}`}
                    className="flex-1 rounded-lg border border-primary bg-primary/5 py-2 text-center text-xs font-semibold text-primary transition hover:bg-primary hover:text-white"
                  >
                    {language === "ur" ? "فیس" : "Fees"}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </LoadingReveal>
  );
}
