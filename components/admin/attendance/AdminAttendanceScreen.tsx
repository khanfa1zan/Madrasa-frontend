"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api/api-client";
import { Skeleton } from "@/components/ui/Skeleton";
import { useLanguage } from "@/providers/LanguageProvider";
import AdminMarkAttendance from "./AdminMarkAttendance";
import AdminViewAttendance from "./AdminViewAttendance";
import AdminQRAttendance from "./AdminQRAttendance";

type AttendanceTab = "MARK" | "VIEW" | "QR";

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

export default function AdminAttendanceScreen() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { t, language } = useLanguage();

  const batchIdParam = searchParams.get("batchId");
  const batchId = batchIdParam ? Number(batchIdParam) : null;

  const [activeTab, setActiveTab] = useState<AttendanceTab>("MARK");
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loadingBatches, setLoadingBatches] = useState(true);

  useEffect(() => {
    async function fetchBatches() {
      try {
        const response = await apiRequest<Batch[]>("/api/batches/active");
        setBatches(response);
      } catch {
        // silent — batch list is only needed for the selector
      } finally {
        setLoadingBatches(false);
      }
    }
    fetchBatches();
  }, []);

  const tabs: { label: string; value: AttendanceTab }[] = [
    { label: t.attendancePage.tabMark, value: "MARK" },
    { label: t.attendancePage.tabView, value: "VIEW" },
    { label: t.attendancePage.tabQr, value: "QR" },
  ];

  const selectedBatchName =
    batches.find((batch) => batch.id === batchId)?.batchName ?? undefined;

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">{t.attendancePage.title}</h1>
        <p className="mt-1 text-sm text-text-muted">
          {language === "ur"
            ? "طلبہ کی حاضری کا انتظام اور جائزہ لیں۔"
            : "Manage and view student attendance."}
        </p>
      </div>

      {/* Batch selector when no batch in URL */}
      {!batchId && (
        <div className="space-y-2">
          <label className="text-sm font-medium">{t.common.selectBatch}</label>

          {loadingBatches ? (
            <div className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-12 w-full rounded-xl" />
            </div>
          ) : batches.length === 0 ? (
            <p className="text-sm text-text-muted">
              {t.common.noActiveBatchesFound}
            </p>
          ) : (
            <select
              defaultValue=""
              onChange={(e) => {
                const id = e.target.value;
                if (id) router.replace(`/admin/attendance?batchId=${id}`);
              }}
              className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm outline-none focus:border-primary"
            >
              <option value="" disabled>
                {t.common.selectBatch}
              </option>
              {batches.map((batch) => (
                <option key={batch.id} value={batch.id}>
                  {batch.batchName} · {formatTime(batch.startTime)} –{" "}
                  {formatTime(batch.endTime)}
                </option>
              ))}
            </select>
          )}

          <p className="rounded-xl border border-border bg-surface p-5 text-sm text-text-muted">
            {t.common.pleaseSelectBatchFirst}
          </p>
        </div>
      )}

      {batchId && (
        <>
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

          {activeTab === "MARK" && <AdminMarkAttendance batchId={batchId} />}
          {activeTab === "VIEW" && (
            <AdminViewAttendance batchId={batchId} batchName={selectedBatchName} />
          )}
          {activeTab === "QR" && (
            <AdminQRAttendance batchId={batchId} batchName={selectedBatchName} />
          )}
        </>
      )}
    </section>
  );
}
