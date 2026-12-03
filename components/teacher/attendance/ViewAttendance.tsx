
"use client";

import { useMemo, useState } from "react";

type AttendanceStatus = "PRESENT" | "ABSENT";

interface AttendanceRecord {
  id: number;
  studentName: string;
  rollNumber: string;
  date: string;
  status: AttendanceStatus;
  uniformIssues: string[];
}

function formatDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getSampleDate(daysAgo: number) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return formatDate(date);
}

export default function ViewAttendance() {
  const today = formatDate(new Date());

  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [search, setSearch] = useState("");

  const [records] = useState<AttendanceRecord[]>([
    {
      id: 1,
      studentName: "Ahmed Khan",
      rollNumber: "ST001",
      date: getSampleDate(0),
      status: "PRESENT",
      uniformIssues: ["Imama"],
    },
    {
      id: 2,
      studentName: "Mohammed Ali",
      rollNumber: "ST002",
      date: getSampleDate(0),
      status: "ABSENT",
      uniformIssues: [],
    },
    {
      id: 3,
      studentName: "Yusuf Shaikh",
      rollNumber: "ST003",
      date: getSampleDate(1),
      status: "PRESENT",
      uniformIssues: [],
    },
    {
      id: 4,
      studentName: "Ibrahim Patel",
      rollNumber: "ST004",
      date: getSampleDate(2),
      status: "PRESENT",
      uniformIssues: ["Kurta", "ID Card"],
    },
    {
      id: 5,
      studentName: "Usman Khan",
      rollNumber: "ST005",
      date: getSampleDate(3),
      status: "ABSENT",
      uniformIssues: [],
    },
    {
      id: 6,
      studentName: "Abdullah Ansari",
      rollNumber: "ST006",
      date: getSampleDate(5),
      status: "PRESENT",
      uniformIssues: [],
    },
    {
      id: 7,
      studentName: "Hamza Shaikh",
      rollNumber: "ST007",
      date: getSampleDate(10),
      status: "PRESENT",
      uniformIssues: ["Imama"],
    },
  ]);

  const setToday = () => {
    setStartDate(today);
    setEndDate(today);
  };

  const setThisWeek = () => {
    const date = new Date();
    const day = date.getDay();
    const difference = day === 0 ? 6 : day - 1;

    const monday = new Date(date);
    monday.setDate(date.getDate() - difference);

    setStartDate(formatDate(monday));
    setEndDate(today);
  };

  const setThisMonth = () => {
    const firstDay = new Date(
      new Date().getFullYear(),
      new Date().getMonth(),
      1
    );

    setStartDate(formatDate(firstDay));
    setEndDate(today);
  };

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const matchesDate =
        record.date >= startDate && record.date <= endDate;

      const matchesSearch =
        record.studentName
          .toLowerCase()
          .includes(search.toLowerCase()) ||
        record.rollNumber.toLowerCase().includes(search.toLowerCase());

      return matchesDate && matchesSearch;
    });
  }, [records, startDate, endDate, search]);

  const presentCount = filteredRecords.filter(
    (record) => record.status === "PRESENT"
  ).length;

  const absentCount = filteredRecords.filter(
    (record) => record.status === "ABSENT"
  ).length;

  return (
    <section className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold">Attendance History</h2>
        <p className="mt-1 text-sm text-text-muted">
          View and filter your batch attendance records.
        </p>
      </div>

      {/* Date Range Filters */}
      <div className="rounded-xl border border-border bg-surface p-4">
        <h3 className="mb-3 text-sm font-semibold">Date Range</h3>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={setToday}
            className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-surface-muted"
          >
            Today
          </button>

          <button
            onClick={setThisWeek}
            className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-surface-muted"
          >
            This Week
          </button>

          <button
            onClick={setThisMonth}
            className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-surface-muted"
          >
            This Month
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-text-muted">
              From
            </label>
            <input
              type="date"
              value={startDate}
              max={endDate}
              onChange={(event) => setStartDate(event.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-text-muted">
              To
            </label>
            <input
              type="date"
              value={endDate}
              min={startDate}
              max={today}
              onChange={(event) => setEndDate(event.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-text-muted">Present</p>
          <p className="mt-1 text-2xl font-semibold text-primary">
            {presentCount}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4">
          <p className="text-xs text-text-muted">Absent</p>
          <p className="mt-1 text-2xl font-semibold text-red-600">
            {absentCount}
          </p>
        </div>
      </div>

      {/* Search */}
      <div>
        <input
          type="search"
          placeholder="Search student name or roll number..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="w-full rounded-lg border border-border bg-surface px-4 py-3 text-sm outline-none focus:border-primary"
        />
      </div>

      {/* Attendance Records */}
      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="border-b border-border px-4 py-3">
          <h3 className="text-sm font-semibold">Attendance Records</h3>
          <p className="mt-1 text-xs text-text-muted">
            {filteredRecords.length} records found
          </p>
        </div>

        {filteredRecords.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-text-muted">
            No attendance records found for this date range.
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filteredRecords.map((record) => (
              <div
                key={record.id}
                className="flex items-start justify-between gap-3 px-4 py-4"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium">
                    {record.studentName}
                  </p>

                  <p className="mt-1 text-xs text-text-muted">
                    {record.rollNumber} · {record.date}
                  </p>

                  {record.uniformIssues.length > 0 && (
                    <p className="mt-2 text-xs text-amber-700">
                      Uniform: {record.uniformIssues.join(", ")}
                    </p>
                  )}
                </div>

                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
                    record.status === "PRESENT"
                      ? "bg-green-100 text-green-700"
                      : "bg-red-100 text-red-700"
                  }`}
                >
                  {record.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
