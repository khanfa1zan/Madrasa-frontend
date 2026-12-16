"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useLanguage } from "@/providers/LanguageProvider";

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

type StatusFilter = "ALL" | "PAID" | "OVERDUE";

export default function FeesList({ students, onMarkPaid }: FeesListProps) {
  const { t } = useLanguage();
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<StatusFilter>("ALL");

  const getStatus = (student: FeeStudent) =>
    student.overdueMonths === 0 ? "PAID" : "OVERDUE";

  const paidCount = students.filter(
    (student) => getStatus(student) === "PAID",
  ).length;

  const overdueCount = students.length - paidCount;

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();

    return students.filter((student) => {
      const matchesSearch =
        student.fullName.toLowerCase().includes(query) ||
        student.rollNumber.toLowerCase().includes(query);

      const matchesStatus =
        activeFilter === "ALL" || getStatus(student) === activeFilter;

      return matchesSearch && matchesStatus;
    });
  }, [students, search, activeFilter]);

  const filters: { label: string; value: StatusFilter; count: number }[] = [
    { label: t.feesPage.allLabel, value: "ALL", count: students.length },
    { label: t.feesPage.paid, value: "PAID", count: paidCount },
    { label: t.feesPage.overdue, value: "OVERDUE", count: overdueCount },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <motion.div
          layout
          className="rounded-xl border border-green-100 bg-surface p-4"
        >
          <p className="text-xs font-medium text-text-muted">
            {t.feesPage.paid}
          </p>
          <motion.p
            key={paidCount}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-2 text-2xl font-bold text-green-700"
          >
            {paidCount}
          </motion.p>
        </motion.div>

        <motion.div
          layout
          className="rounded-xl border border-red-100 bg-surface p-4"
        >
          <p className="text-xs font-medium text-text-muted">
            {t.feesPage.overdue}
          </p>
          <motion.p
            key={overdueCount}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-2 text-2xl font-bold text-red-600"
          >
            {overdueCount}
          </motion.p>
        </motion.div>
      </div>

      <input
        type="search"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder={t.feesPage.searchPlaceholder}
        className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm outline-none focus:border-primary"
      />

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

      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="grid grid-cols-9 gap-2 bg-surface-muted px-3 py-3 text-[10px] font-bold uppercase tracking-wide text-text-muted">
          <div className="col-span-4">{t.feesPage.fullNameCol}</div>
          <div className="col-span-2">{t.feesPage.statusCol}</div>
          <div className="col-span-3 text-end">{t.feesPage.actionCol}</div>
        </div>

        <AnimatePresence mode="popLayout" initial={false}>
          {filteredStudents.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="px-4 py-10 text-center text-sm text-text-muted"
            >
              {t.feesPage.noFeeRecords}
            </motion.div>
          ) : (
            filteredStudents.map((student) => {
              const isPaid = getStatus(student) === "PAID";

              return (
                <motion.div
                  layout
                  key={student.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.2 }}
                  className="grid grid-cols-9 items-center gap-2 border-t border-border px-3 py-4"
                >
                  <div className="col-span-4 min-w-0">
                    <p className="truncate text-xs font-semibold">
                      {student.fullName}
                    </p>
                  </div>

                  <div className="col-span-2">
                    {isPaid ? (
                      <span className="inline-flex rounded-full bg-green-100 px-2 py-1 text-[10px] font-bold text-green-800">
                        {t.feesPage.paid}
                      </span>
                    ) : (
                      <span className="inline-flex rounded-full bg-red-100 px-2 py-1 text-[10px] font-bold text-red-700">
                        {t.feesPage.overdue} · {student.overdueMonths}M
                      </span>
                    )}
                  </div>

                  <div className="col-span-3 text-end">
                    {!isPaid ? (
                      <button
                        type="button"
                        onClick={() => onMarkPaid(student)}
                        className="rounded-lg border border-primary px-2 py-2 text-[10px] font-bold text-primary transition hover:bg-primary hover:text-white"
                      >
                        {t.feesPage.markPaid}
                      </button>
                    ) : (
                      <span className="text-[10px] font-medium text-text-muted">
                        {t.feesPage.receipt}
                      </span>
                    )}
                  </div>
                </motion.div>
              );
            })
          )}
        </AnimatePresence>
      </div>

      <p className="text-xs text-text-muted">
        {t.feesPage.showingPrefix} {filteredStudents.length} {t.studentsPage.of}{" "}
        {students.length} {t.common.students}
      </p>
    </div>
  );
}
