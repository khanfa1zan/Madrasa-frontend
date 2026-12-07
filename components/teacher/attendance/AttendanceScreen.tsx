"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";

import MarkAttendance from "@/components/teacher/attendance/MarkAttendance";
import ViewAttendance from "@/components/teacher/attendance/ViewAttendance";
import QRAttendance from "@/components/teacher/attendance/QRAttendance";

type AttendanceTab = "MARK" | "VIEW" | "QR";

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

  const tabs: { label: string; value: AttendanceTab }[] = [
    { label: "Mark Attendance", value: "MARK" },
    { label: "View Attendance", value: "VIEW" },
    { label: "QR Scanner", value: "QR" },
  ];

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">Attendance</h1>
        <p className="mt-1 text-sm text-text-muted">
          Manage and review student attendance.
        </p>
      </div>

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

      {activeTab === "MARK" && <MarkAttendance batchId={batchId} />}

      {activeTab === "VIEW" && <ViewAttendance batchId={batchId} />}

      {activeTab === "QR" && <QRAttendance batchId={batchId} />}
    </section>
  );
}
