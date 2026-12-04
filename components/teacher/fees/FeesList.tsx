
"use client";

export interface FeeStudent {
  id: number;
  rollNumber: string;
  fullName: string;
  status: "PAID" | "OVERDUE";
  overdueMonths: number;
}

interface FeesListProps {
  students: FeeStudent[];
  onMarkPaid: (student: FeeStudent) => void;
}

import { useMemo, useState } from "react";

type StatusFilter = "ALL" | "PAID" | "OVERDUE";

export default function FeesList({
  students,
  onMarkPaid,
}: FeesListProps) {
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<StatusFilter>("ALL");

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();

    return students.filter((student) => {
      const matchesSearch =
        student.fullName.toLowerCase().includes(query) ||
        student.rollNumber.toLowerCase().includes(query);

      const matchesStatus =
        activeFilter === "ALL" ||
        student.status === activeFilter;

      return matchesSearch && matchesStatus;
    });
  }, [students, search, activeFilter]);

  const paidCount = students.filter(
    (student) => student.status === "PAID",
  ).length;

  const overdueCount = students.length - paidCount;

  const filters: { label: string; value: StatusFilter; count: number }[] = [
    { label: "All", value: "ALL", count: students.length },
    { label: "Paid", value: "PAID", count: paidCount },
    { label: "Overdue", value: "OVERDUE", count: overdueCount },
  ];

  return (
    <div className="space-y-4">
      {/* Summary */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-green-100 bg-surface p-4">
          <p className="text-xs font-medium text-text-muted">Paid</p>
          <p className="mt-2 text-2xl font-bold text-green-700">
            {paidCount}
          </p>
        </div>

        <div className="rounded-xl border border-red-100 bg-surface p-4">
          <p className="text-xs font-medium text-text-muted">Overdue</p>
          <p className="mt-2 text-2xl font-bold text-red-600">
            {overdueCount}
          </p>
        </div>
      </div>

      {/* Search */}
      <input
        type="search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder="Search student by name or roll no."
        className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm outline-none focus:border-primary"
      />

      {/* Status Filters */}
      <div className="grid grid-cols-3 gap-2">
        {filters.map((filter) => (
          <button
            key={filter.value}
            type="button"
            onClick={() => setActiveFilter(filter.value)}
            className={`rounded-xl border px-2 py-3 text-sm font-semibold transition ${
              activeFilter === filter.value
                ? "border-primary bg-primary text-white"
                : "border-border bg-surface text-text-secondary"
            }`}
          >
            {filter.label} ({filter.count})
          </button>
        ))}
      </div>

      {/* Records */}
      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="grid grid-cols-12 gap-2 bg-surface-muted px-3 py-3 text-[10px] font-bold uppercase tracking-wide text-text-muted">
          <div className="col-span-2">Roll</div>
          <div className="col-span-4">Full Name</div>
          <div className="col-span-3">Status</div>
          <div className="col-span-3 text-right">Action</div>
        </div>

        {filteredStudents.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-text-muted">
            No fee records found.
          </div>
        ) : (
          filteredStudents.map((student) => (
            <div
              key={student.id}
              className="grid grid-cols-12 items-center gap-2 border-t border-border px-3 py-4"
            >
              <div className="col-span-2 text-xs font-bold text-text-muted">
                {student.rollNumber}
              </div>

              <div className="col-span-4 min-w-0">
                <p className="truncate text-xs font-semibold">
                  {student.fullName}
                </p>
              </div>

              <div className="col-span-3">
                {student.status === "PAID" ? (
                  <span className="inline-flex rounded-full bg-green-100 px-2 py-1 text-[10px] font-bold text-green-800">
                    Paid
                  </span>
                ) : (
                  <span className="inline-flex rounded-full bg-red-100 px-2 py-1 text-[10px] font-bold text-red-700">
                    Overdue · {student.overdueMonths}M
                  </span>
                )}
              </div>

              <div className="col-span-3 text-right">
                {student.status === "OVERDUE" ? (
                  <button
                    type="button"
                    onClick={() => onMarkPaid(student)}
                    className="rounded-lg border border-primary px-2 py-2 text-[10px] font-bold text-primary transition hover:bg-primary hover:text-white"
                  >
                    Mark Paid
                  </button>
                ) : (
                  <span className="text-[10px] font-medium text-text-muted">
                    Receipt ✓
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <p className="text-xs text-text-muted">
        Showing {filteredStudents.length} of {students.length} students
      </p>
    </div>
  );
}
