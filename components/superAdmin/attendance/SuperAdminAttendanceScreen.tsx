"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

import MarkAttendance from "@/components/teacher/attendance/MarkAttendance";
import ViewAttendance from "@/components/teacher/attendance/ViewAttendance";
import QRAttendance from "@/components/teacher/attendance/QRAttendance";
import SuperAdminBottomNav from "../layout/SuperAdminBottomNav";
import TeacherAttendanceReport from "@/components/superAdmin/attendance/TeacherAttendanceReport";

type AttendanceTab = "MARK" | "VIEW" | "QR" | "TEACHER";

const navigation = [
  { label: "Overview", href: "/super-admin", icon: "▦" },
  { label: "Batches", href: "/super-admin/batches", icon: "▤" },
  { label: "Students", href: "/super-admin/students", icon: "♙" },
  { label: "Attendance", href: "/super-admin/attendance", icon: "▣" },
  { label: "Fees", href: "/super-admin/fees", icon: "₹" },
];

export default function SuperAdminAttendanceScreen() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const batchId = Number(searchParams.get("batchId"));

  const [activeTab, setActiveTab] = useState<AttendanceTab>("MARK");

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
            Manage student attendance.
          </p>
        </section>

        {!batchId || Number.isNaN(batchId) ? (
          <p className="rounded-xl border border-border bg-surface p-5 text-center text-sm text-text-muted">
            Please select a batch first.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-3 rounded-xl border border-border bg-surface p-1">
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

            {activeTab === "MARK" && <MarkAttendance batchId={batchId} />}

            {activeTab === "VIEW" && <ViewAttendance batchId={batchId} />}

            {activeTab === "QR" && <QRAttendance batchId={batchId} />}
          </>
        )}
      </main>

      {/* <SuperAdminBottomNav
        batchId={batchId && !Number.isNaN(batchId) ? batchId : undefined}
      /> */}
      {activeTab === "TEACHER" && <TeacherAttendanceReport batchId={batchId} />}
    </div>
  );
}
