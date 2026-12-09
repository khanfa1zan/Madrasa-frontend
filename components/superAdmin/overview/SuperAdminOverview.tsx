"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { apiRequest } from "@/lib/api/api-client";

interface Batch {
  id: number;
  batchName: string;
  startTime: string;
  endTime: string;
  isActive: boolean;
}

interface FeeSummary {
  totalStudents: number;
  paidCount: number;
  overdueCount: number;
  totalExpectedAmount: number;
  totalPaidAmount: number;
  totalOverdueAmount: number;
}

interface BatchFinancial extends Batch {
  financial: FeeSummary;
}

const navigation = [
  { label: "Overview", href: "/super-admin", icon: "▦" },
  { label: "Batches", href: "/super-admin/batches", icon: "▤" },
  { label: "Students", href: "/super-admin/students", icon: "♙" },
  { label: "Attendance", href: "/super-admin/attendance", icon: "▣" },
  { label: "Fees", href: "/super-admin/fees", icon: "₹" },
];

function getCurrentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function formatCurrency(amount: number) {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function formatMonth(month: string) {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(year, monthNumber - 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
}

export default function SuperAdminOverview() {
  const pathname = usePathname();

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth);
  const [overall, setOverall] = useState<FeeSummary | null>(null);
  const [batches, setBatches] = useState<BatchFinancial[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function fetchOverview() {
      try {
        setLoading(true);
        setError("");

        const feeMonth = `${selectedMonth}-01`;

        const [summary, batchList] = await Promise.all([
          apiRequest<FeeSummary>(`/api/fees/summary?feeMonth=${feeMonth}`),
          apiRequest<Batch[]>("/api/batches"),
        ]);

        const batchResults = await Promise.all(
          batchList.map(async (batch) => {
            const financial = await apiRequest<FeeSummary>(
              `/api/fees/summary?feeMonth=${feeMonth}&batchId=${batch.id}`,
            );

            return { ...batch, financial };
          }),
        );

        if (!active) return;

        setOverall(summary);
        setBatches(batchResults);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Failed to load financial overview.",
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void fetchOverview();

    return () => {
      active = false;
    };
  }, [selectedMonth]);

  const collectionRate =
    overall && overall.totalExpectedAmount > 0
      ? Math.round(
          (overall.totalPaidAmount / overall.totalExpectedAmount) * 100,
        )
      : 0;

  const financialCards = overall
    ? [
        {
          label: "Expected Revenue",
          amount: overall.totalExpectedAmount,
          icon: "▤",
          style: "bg-emerald-50 border-emerald-100 text-emerald-800",
          amountStyle: "text-emerald-800",
        },
        {
          label: "Collected Amount",
          amount: overall.totalPaidAmount,
          icon: "₹",
          style: "bg-blue-50 border-blue-100 text-blue-800",
          amountStyle: "text-blue-700",
        },
        {
          label: "Outstanding Amount",
          amount: overall.totalOverdueAmount,
          icon: "●",
          style: "bg-rose-50 border-rose-100 text-rose-800",
          amountStyle: "text-rose-700",
        },
        {
          label: "Collection Rate",
          amount: collectionRate,
          icon: "▥",
          style: "bg-purple-50 border-purple-100 text-purple-800",
          amountStyle: "text-purple-700",
          percentage: true,
        },
      ]
    : [];

  return (
    <div className="min-h-screen bg-background pb-24">
      <main className="fix space-y-5 py-4">
        {loading && !overall ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="h-16 animate-pulse rounded-xl bg-surface-muted" />
              <div className="h-16 animate-pulse rounded-xl bg-surface-muted" />
            </div>
            <div className="h-8 w-1/2 animate-pulse rounded-lg bg-surface-muted" />
            <div className="grid grid-cols-2 gap-3">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="h-24 animate-pulse rounded-xl bg-surface-muted"
                />
              ))}
            </div>
          </div>
        ) : (
          <>
            {overall && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-center justify-between rounded-xl border border-border bg-surface p-3 shadow-sm">
                    <div>
                      <p className="text-[10px] font-medium uppercase tracking-wide text-text-muted">
                        Total Students
                      </p>
                      <p className="mt-1 text-xl font-bold text-text-primary">
                        {overall.totalStudents}
                      </p>
                    </div>
                    <span className="text-xl text-primary">♙</span>
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-border bg-surface p-3 shadow-sm">
                    <div>
                      <p className="text-[10px] font-medium uppercase tracking-wide text-text-muted">
                        Total Batches
                      </p>
                      <p className="mt-1 text-xl font-bold text-text-primary">
                        {batches.length}
                      </p>
                    </div>
                    <span className="text-xl text-primary">▤</span>
                  </div>
                </div>

                <section className="space-y-3">
                  <div>
                    <h1 className="text-lg font-bold text-text-primary">
                      Financial Overview
                    </h1>

                    <div className="mt-2 flex items-center gap-2 rounded-xl border border-border bg-surface px-3">
                      <span className="text-text-muted">▣</span>
                      <input
                        type="month"
                        value={selectedMonth}
                        onChange={(event) => {
                          if (event.target.value) {
                            setSelectedMonth(event.target.value);
                          }
                        }}
                        className="h-10 min-w-0 flex-1 bg-transparent text-sm font-medium text-text-primary outline-none"
                      />
                      <span className="text-text-muted">›</span>
                    </div>
                    <p className="mt-1 text-xs text-text-muted">
                      {formatMonth(selectedMonth)}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {financialCards.map((card, index) => (
                      <motion.div
                        key={card.label}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.06 }}
                        className={`rounded-xl border p-3 shadow-sm ${card.style}`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/70 text-sm">
                            {card.icon}
                          </span>
                          <p className="text-xs font-medium leading-tight">
                            {card.label}
                          </p>
                        </div>
                        <p
                          className={`mt-3 text-lg font-bold ${card.amountStyle}`}
                        >
                          {card.percentage
                            ? `${card.amount}%`
                            : formatCurrency(card.amount)}
                        </p>
                      </motion.div>
                    ))}
                  </div>
                </section>

                <section className="space-y-3">
                  <h2 className="text-base font-bold text-text-primary">
                    Batch-wise Collection
                  </h2>

                  {error && (
                    <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                      {error}
                    </p>
                  )}

                  {batches.map((batch, index) => {
                    const expected = batch.financial.totalExpectedAmount;
                    const collected = batch.financial.totalPaidAmount;
                    const rate =
                      expected > 0
                        ? Math.round((collected / expected) * 100)
                        : 0;

                    return (
                      <motion.div
                        key={batch.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.04 }}
                      >
                        <Link
                          href={`/super-admin/batches/${batch.id}`}
                          className="block rounded-xl border border-border bg-surface p-3 shadow-sm transition hover:border-primary/30"
                        >
                          <div className="flex items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-primary">
                              ♙
                            </span>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <p className="truncate text-sm font-semibold text-text-primary">
                                  {batch.batchName}
                                </p>
                                <p className="shrink-0 text-xs font-semibold text-text-primary">
                                  {formatCurrency(collected)} /{" "}
                                  {formatCurrency(expected)}
                                </p>
                              </div>

                              <div className="mt-1 flex items-center justify-between gap-2">
                                <p className="text-[11px] text-text-muted">
                                  {batch.financial.totalStudents} Students
                                </p>
                                <p className="text-[11px] font-semibold text-text-primary">
                                  {rate}%
                                </p>
                              </div>

                              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-muted">
                                <div
                                  className="h-full rounded-full bg-primary transition-all"
                                  style={{ width: `${rate}%` }}
                                />
                              </div>
                            </div>

                            <span className="text-text-muted">›</span>
                          </div>
                        </Link>
                      </motion.div>
                    );
                  })}

                  {batches.length === 0 && (
                    <p className="rounded-xl border border-border bg-surface p-6 text-center text-sm text-text-muted">
                      No batches found.
                    </p>
                  )}
                </section>
              </>
            )}
          </>
        )}
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(0,0,0,0.05)] backdrop-blur">
        <div className="fix grid grid-cols-5 py-2">
          {navigation.map((item) => {
            const selected = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-1 rounded-lg py-1 text-[10px] font-medium transition ${
                  selected
                    ? "text-primary"
                    : "text-text-muted hover:text-primary"
                }`}
              >
                <span className="text-xl leading-6">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
