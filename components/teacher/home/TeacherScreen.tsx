"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiRequest, ApiError } from "@/lib/api/api-client";
import { DashboardSkeleton, LoadingReveal } from "@/components/ui/Skeleton";
import { useAppSelector } from "@/lib/store/hooks";

interface Batch {
  id: number;
  batchName: string;
  startTime: string;
  endTime: string;
  active: boolean;
}

function formatTime(time: string): string {
  const [hours, minutes] = time.split(":").map(Number);

  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export default function TeacherScreen() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const user = useAppSelector((state) => state.auth.user);

  useEffect(() => {
    async function fetchBatches() {
      try {
        const response = await apiRequest<Batch[]>("/api/batches/my");
        setBatches(response);
      } catch (error) {
        if (error instanceof ApiError) {
          setError(`Unable to load batches (${error.status}).`);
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
    return <DashboardSkeleton variant="teacherHome" />;
  }

  return (
    <LoadingReveal>
      <section className="space-y-3">
        <div className="rounded-lg border border-border bg-surface-muted px-3 py-3">
          <h2 className="text-lg font-bold text-primary">
            Assalamu Alaikum, {user?.fullName || "Teacher"}
          </h2>
          <p className="mt-1 text-sm text-text-secondary">
            {batches.length} assigned {batches.length === 1 ? "batch" : "batches"}
          </p>
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 p-4 text-sm text-red-600">
            {error}
          </p>
        )}

        {!error && batches.length === 0 && (
          <p className="rounded-lg border border-border bg-surface p-4 text-center text-sm text-text-secondary">
            No assigned batches found.
          </p>
        )}

        {!error && batches.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          {batches.map((batch) => (
            <Link
              key={batch.id}
              href={`/teacher/attendance?batchId=${batch.id}`}
              className="flex flex-col justify-between rounded-lg border border-border bg-surface p-3 shadow-sm transition hover:shadow-md"
            >
              <div>
                <h3 className="text-base font-bold">{batch.batchName}</h3>

                <p className="mt-1 w-fit text-xs font-semibold">
                  {formatTime(batch.startTime)} – {formatTime(batch.endTime)}
                </p>
              </div>

              <div className="mt-3 flex items-center justify-end border-t border-border pt-2">
                <span className="text-xs font-bold text-primary">
                  Open <span className="inline-block">→</span>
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
