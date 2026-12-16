"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ChevronRight,
  GraduationCap,
  IndianRupee,
  Layers,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { apiRequest } from "@/lib/api/api-client";
import { DashboardSkeleton, LoadingReveal } from "@/components/ui/Skeleton";
import Spinner from "@/components/ui/Spinner";
import SuperAdminBottomNav from "../layout/SuperAdminBottomNav";
import AnimatedNumber from "./AnimatedNumber";
import MonthPicker from "./MonthPicker";
import { useLanguage } from "@/providers/LanguageProvider";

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

const SECTION_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

function getCurrentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

function formatCurrency(amount: number) {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function formatMonth(month: string, locale: string) {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(year, monthNumber - 1).toLocaleDateString(locale, {
    month: "long",
    year: "numeric",
  });
}

export default function SuperAdminOverview() {
  const { language, t } = useLanguage();
  const locale = language === "ur" ? "ur-PK" : "en-IN";
  const shouldReduceMotion = useReducedMotion();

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

        const activeBatches = batchList.filter((batch) => batch.isActive);

        const batchResults = await Promise.all(
          activeBatches.map(async (batch) => {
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
          label: t.overview.expectedRevenue,
          amount: overall.totalExpectedAmount,
          Icon: Wallet,
          cardStyle: "bg-emerald-50/80 border-emerald-200/70 text-emerald-900",
          iconStyle: "bg-emerald-100/80 text-[#0F5A3E]",
          amountStyle: "text-[#0A452E]",
        },
        {
          label: t.overview.collectedAmount,
          amount: overall.totalPaidAmount,
          Icon: IndianRupee,
          cardStyle: "bg-sky-50/80 border-sky-200/70 text-sky-900",
          iconStyle: "bg-sky-100/80 text-sky-700",
          amountStyle: "text-sky-800",
        },
        {
          label: t.overview.outstandingAmount,
          amount: overall.totalOverdueAmount,
          Icon: AlertCircle,
          cardStyle: "bg-rose-50/80 border-rose-200/70 text-rose-900",
          iconStyle: "bg-rose-100/80 text-rose-700",
          amountStyle: "text-rose-700",
        },
        {
          label: t.overview.collectionRate,
          amount: collectionRate,
          Icon: TrendingUp,
          cardStyle: "bg-violet-50/80 border-violet-200/70 text-violet-900",
          iconStyle: "bg-violet-100/80 text-violet-700",
          amountStyle: "text-violet-800",
          percentage: true,
        },
      ]
    : [];

  const statCards = overall
    ? [
        {
          label: t.overview.totalStudents,
          value: overall.totalStudents,
          Icon: Users,
        },
        {
          label: t.overview.totalBatches,
          value: batches.length,
          Icon: Layers,
        },
      ]
    : [];

  const cardInteractiveProps = shouldReduceMotion
    ? {}
    : {
        whileHover: { y: -2 },
        whileTap: { scale: 0.985 },
      };

  return (
    <div className="min-h-screen bg-background pb-24">
      <main className="fix space-y-6 py-5">
        {loading && !overall ? (
          <DashboardSkeleton variant="overview" />
        ) : (
          <LoadingReveal className="space-y-6">
            {overall ? (
              <>
                {/* Summary Statistics */}
                <section
                  aria-label="Overview statistics"
                  className="grid grid-cols-2 gap-3"
                >
                  {statCards.map((stat, index) => {
                    const StatIcon = stat.Icon;
                    return (
                      <motion.div
                        key={stat.label}
                        initial={
                          shouldReduceMotion
                            ? { opacity: 1 }
                            : { opacity: 0, y: 10 }
                        }
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: shouldReduceMotion ? 0 : 0.4,
                          delay: shouldReduceMotion ? 0 : index * 0.06,
                          ease: SECTION_EASE,
                        }}
                        {...cardInteractiveProps}
                        className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-surface p-3.5 shadow-sm transition-colors hover:border-[#0F5A3E]/30"
                      >
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium uppercase tracking-wider text-text-muted">
                            {stat.label}
                          </p>
                          <p className="mt-1.5 text-2xl font-bold tracking-tight text-text-primary">
                            <AnimatedNumber value={stat.value} />
                          </p>
                        </div>

                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F5A3E]/10 text-[#0F5A3E]">
                          <StatIcon className="h-5 w-5" />
                        </span>
                      </motion.div>
                    );
                  })}
                </section>

                {/* Financial Overview */}
                <section className="space-y-3.5">
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h1 className="text-lg font-bold tracking-tight text-text-primary">
                        {t.overview.financialOverview}
                      </h1>

                      {loading && (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0F5A3E]/10 px-2.5 py-1 text-[11px] font-semibold text-[#0F5A3E]">
                          <Spinner size="xs" />
                          {t.common.updating}
                        </span>
                      )}
                    </div>

                    <MonthPicker
                      value={selectedMonth}
                      onChange={setSelectedMonth}
                    />

                    <p className="px-0.5 text-xs text-text-muted">
                      {t.overview.showingRecordsFor}{" "}
                      <span className="font-medium text-text-secondary">
                        {formatMonth(selectedMonth, locale)}
                      </span>
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {financialCards.map((card, index) => {
                      const MetricIcon = card.Icon;
                      return (
                        <motion.div
                          key={card.label}
                          initial={
                            shouldReduceMotion
                              ? { opacity: 1 }
                              : { opacity: 0, y: 12 }
                          }
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: shouldReduceMotion ? 0 : 0.42,
                            delay: shouldReduceMotion ? 0 : 0.08 + index * 0.06,
                            ease: SECTION_EASE,
                          }}
                          {...cardInteractiveProps}
                          className={`rounded-2xl border p-3.5 shadow-sm transition-colors ${card.cardStyle}`}
                        >
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${card.iconStyle}`}
                            >
                              <MetricIcon className="h-4 w-4" />
                            </span>
                            <p className="text-xs font-medium leading-snug">
                              {card.label}
                            </p>
                          </div>

                          <p
                            className={`mt-3 text-xl font-bold tracking-tight ${card.amountStyle}`}
                          >
                            <AnimatedNumber
                              value={card.amount}
                              format={
                                card.percentage
                                  ? (val) => `${val}%`
                                  : formatCurrency
                              }
                            />
                          </p>
                        </motion.div>
                      );
                    })}
                  </div>
                </section>

                {/* Batch-wise Collection */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-bold tracking-tight text-text-primary">
                      {t.overview.batchWiseCollection}
                    </h2>
                    <span className="text-xs font-medium text-text-muted">
                      {batches.length}{" "}
                      {batches.length === 1
                        ? t.common.batch
                        : t.common.batches}
                    </span>
                  </div>

                  {error && (
                    <p
                      role="alert"
                      className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                    >
                      {error}
                    </p>
                  )}

                  <div className="space-y-2.5">
                    {batches.map((batch, index) => {
                      const expected = batch.financial.totalExpectedAmount;
                      const collected = batch.financial.totalPaidAmount;
                      const rate =
                        expected > 0
                          ? Math.round((collected / expected) * 100)
                          : 0;
                      const clampedRate = Math.min(100, Math.max(0, rate));

                      return (
                        <motion.div
                          key={batch.id}
                          initial={
                            shouldReduceMotion
                              ? { opacity: 1 }
                              : { opacity: 0, y: 10 }
                          }
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: shouldReduceMotion ? 0 : 0.38,
                            delay: shouldReduceMotion
                              ? 0
                              : Math.min(index * 0.05, 0.35),
                            ease: SECTION_EASE,
                          }}
                          whileHover={
                            shouldReduceMotion ? undefined : { y: -2 }
                          }
                          whileTap={
                            shouldReduceMotion ? undefined : { scale: 0.99 }
                          }
                        >
                          <Link
                            href={`/super-admin/fees?batchId=${batch.id}`}
                            className="group block rounded-2xl border border-border bg-surface p-3.5 shadow-sm transition-colors hover:border-[#0F5A3E]/35"
                          >
                            <div className="flex items-center gap-3">
                              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F5A3E]/10 text-[#0F5A3E] transition-colors group-hover:bg-[#0F5A3E] group-hover:text-white">
                                <GraduationCap className="h-5 w-5" />
                              </span>

                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <p className="truncate text-sm font-semibold text-text-primary">
                                    {batch.batchName}
                                  </p>
                                  <p className="shrink-0 text-xs font-semibold tabular-nums text-text-primary">
                                    {formatCurrency(collected)}{" "}
                                    <span className="font-normal text-text-muted">
                                      / {formatCurrency(expected)}
                                    </span>
                                  </p>
                                </div>

                                <div className="mt-1 flex items-center justify-between gap-2">
                                  <p className="text-[11px] font-medium text-text-muted">
                                    {batch.financial.totalStudents}{" "}
                                    {t.common.students}
                                  </p>
                                  <p className="text-[11px] font-bold tabular-nums text-[#0F5A3E]">
                                    {rate}%
                                  </p>
                                </div>

                                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-muted">
                                  <motion.div
                                    initial={
                                      shouldReduceMotion
                                        ? { width: `${clampedRate}%` }
                                        : { width: "0%" }
                                    }
                                    animate={{ width: `${clampedRate}%` }}
                                    transition={{
                                      duration: shouldReduceMotion ? 0 : 0.65,
                                      delay: shouldReduceMotion
                                        ? 0
                                        : Math.min(index * 0.05, 0.3),
                                      ease: SECTION_EASE,
                                    }}
                                    className="h-full rounded-full bg-[#0F5A3E]"
                                  />
                                </div>
                              </div>

                              <ChevronRight className="h-4 w-4 shrink-0 text-text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-[#0F5A3E] rtl:rotate-180" />
                            </div>
                          </Link>
                        </motion.div>
                      );
                    })}
                  </div>

                  {batches.length === 0 && (
                    <p className="rounded-2xl border border-border bg-surface p-6 text-center text-sm text-text-muted">
                      {t.common.noBatchesFound}
                    </p>
                  )}
                </section>
              </>
            ) : (
              error && (
                <p
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                >
                  {error}
                </p>
              )
            )}
          </LoadingReveal>
        )}
      </main>

      {/* <SuperAdminBottomNav /> */}
    </div>
  );
}
