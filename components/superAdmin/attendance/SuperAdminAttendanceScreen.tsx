"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { apiRequest } from "@/lib/api/api-client";
import { Skeleton } from "@/components/ui/Skeleton";
import MarkAttendance from "@/components/teacher/attendance/MarkAttendance";
import ViewAttendance from "@/components/teacher/attendance/ViewAttendance";
import QRAttendance from "@/components/teacher/attendance/QRAttendance";
import TeacherAttendanceReport from "@/components/superAdmin/attendance/TeacherAttendanceReport";

type AttendanceTab = "MARK" | "VIEW" | "QR" | "TEACHER";

interface Batch {
  id: number;
  batchName: string;
  startTime: string;
  endTime: string;
  isActive: boolean;
}

export default function SuperAdminAttendanceScreen() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const batchIdFromUrl = Number(searchParams.get("batchId"));

  const [batches, setBatches] = useState<Batch[]>([]);
  const [loadingBatches, setLoadingBatches] = useState(true);
  const [batchError, setBatchError] = useState("");
  const [activeTab, setActiveTab] = useState<AttendanceTab>("MARK");

  useEffect(() => {
    let active = true;

    async function fetchBatches() {
      try {
        const response = await apiRequest<Batch[]>("/api/batches");

        if (!active) return;

        setBatches(response.filter((batch) => batch.isActive));
      } catch (err) {
        if (!active) return;
        setBatchError(
          err instanceof Error ? err.message : "Failed to load batches.",
        );
      } finally {
        if (active) setLoadingBatches(false);
      }
    }

    void fetchBatches();

    return () => {
      active = false;
    };
  }, []);

  const selectedBatchId = useMemo(() => {
    if (batches.length === 0) return null;
    const validBatch = batches.some((batch) => batch.id === batchIdFromUrl);
    return validBatch ? batchIdFromUrl : batches[0].id;
  }, [batches, batchIdFromUrl]);

  useEffect(() => {
    if (loadingBatches || batches.length === 0 || selectedBatchId === null) {
      return;
    }

    const validBatch = batches.some((batch) => batch.id === batchIdFromUrl);
    if (!validBatch) {
      router.replace(`${pathname}?batchId=${selectedBatchId}`);
    }
  }, [batches, batchIdFromUrl, loadingBatches, pathname, router, selectedBatchId]);

  const selectedBatch = useMemo(
    () => batches.find((batch) => batch.id === selectedBatchId) ?? null,
    [batches, selectedBatchId],
  );

  function handleBatchChange(id: number) {
    router.replace(`${pathname}?batchId=${id}`);
  }

  const tabs: { id: AttendanceTab; label: string }[] = [
    { id: "MARK", label: "Mark" },
    { id: "VIEW", label: "View" },
    { id: "QR", label: "QR Scanner" },
    { id: "TEACHER", label: "Teacher Attendance" },
  ];

  return (
    <div className="min-h-screen bg-background pb-24">
      <main className="fix space-y-5 py-4">
        <section>
          <h1 className="text-xl font-bold text-text-primary">Attendance</h1>
          <p className="mt-1 text-xs text-text-muted">
            Manage student and teacher attendance.
          </p>
        </section>

        {loadingBatches ? (
          <div
            role="status"
            aria-busy="true"
            aria-label="Loading batches..."
            className="space-y-2"
          >
            <span className="sr-only">Loading batches...</span>
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-12 w-full rounded-xl" />
          </div>
        ) : batchError ? (
          <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {batchError}
          </p>
        ) : batches.length === 0 || selectedBatchId === null ? (
          <p className="rounded-xl border border-border bg-surface p-5 text-center text-sm text-text-muted">
            No active batches found.
          </p>
        ) : (
          <>
            <div className="space-y-1.5">
              <label
                htmlFor="attendance-batch"
                className="block text-xs font-semibold text-text-secondary"
              >
                Select Batch
              </label>
              <select
                id="attendance-batch"
                value={selectedBatchId}
                onChange={(event) =>
                  handleBatchChange(Number(event.target.value))
                }
                className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm outline-none focus:border-primary"
              >
                {batches.map((batch) => (
                  <option key={batch.id} value={batch.id}>
                    {batch.batchName}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-1 rounded-xl border border-border bg-surface p-1 sm:grid-cols-4">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-lg px-2 py-2.5 text-xs font-semibold transition ${
                    activeTab === tab.id
                      ? "bg-primary text-white"
                      : "text-text-muted hover:text-primary"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {activeTab === "MARK" && <MarkAttendance batchId={selectedBatchId} />}

            {activeTab === "VIEW" && (
              <ViewAttendance
                batchId={selectedBatchId}
                batchName={selectedBatch?.batchName}
              />
            )}

            {activeTab === "QR" && (
              <QRAttendance
                batchId={selectedBatchId}
                batchName={selectedBatch?.batchName}
              />
            )}

            {activeTab === "TEACHER" && (
              <TeacherAttendanceReport batchId={selectedBatchId} />
            )}
          </>
        )}
      </main>
    </div>
  );
}
