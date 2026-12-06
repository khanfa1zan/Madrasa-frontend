"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import MarkAttendance from "@/components/teacher/attendance/MarkAttendance";
import ViewAttendance from "@/components/teacher/attendance/ViewAttendance";

type AttendanceTab = "MARK" | "VIEW";

export default function AttendanceScreen() {
  const searchParams = useSearchParams();
  const batchId = Number(searchParams.get("batchId"));
  const [activeTab, setActiveTab] = useState<AttendanceTab>("MARK");

  if (!batchId || Number.isNaN(batchId)) {
    return (
      <p className="rounded-xl border border-border bg-surface p-5 text-sm text-text-muted">
        Please select a batch first.
      </p>
    );
  }

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">Attendance</h1>
        <p className="mt-1 text-sm text-text-muted">
          Manage and review student attendance.
        </p>
      </div>

      <div className="grid grid-cols-2 rounded-xl bg-surface-muted p-1">
        <button
          onClick={() => setActiveTab("MARK")}
          className={`rounded-lg py-3 text-sm font-medium transition ${
            activeTab === "MARK"
              ? "bg-primary text-white shadow-sm"
              : "text-text-muted"
          }`}
        >
          Mark Attendance
        </button>

        <button
          onClick={() => setActiveTab("VIEW")}
          className={`rounded-lg py-3 text-sm font-medium transition ${
            activeTab === "VIEW"
              ? "bg-primary text-white shadow-sm"
              : "text-text-muted"
          }`}
        >
          View Attendance
        </button>
      </div>

      {activeTab === "MARK" ? (
        <MarkAttendance batchId={batchId} />
      ) : (
        <ViewAttendance batchId={batchId} />
      )}
    </section>
  );
}
