"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { apiRequest } from "@/lib/api/api-client";
import {
  DashboardSkeleton,
  LoadingReveal,
  Skeleton,
} from "@/components/ui/Skeleton";
import Spinner from "@/components/ui/Spinner";
import { useToast } from "@/providers/ToastProvider";
import { useLanguage } from "@/providers/LanguageProvider";

import FeesList, { type FeeStudent } from "@/components/teacher/fees/FeesList";
import MarkPaidModal, {
  type FeeMonth,
} from "@/components/teacher/fees/MarkPaidModal";
import PaymentSuccessModal from "@/components/teacher/fees/PaymentSuccessModal";
import SuperAdminBottomNav from "../layout/SuperAdminBottomNav";

interface Props {
  batchId: string;
}

interface FeeResponse {
  id: number;
  studentId: number;
  studentName: string;
  feeMonth: string;
  dueDate: string;
  status: "PAID" | "OVERDUE";
  paidAt: string | null;
  paidBy: number | null;
}

interface FeeSummary {
  totalStudents: number;
  paidCount: number;
  overdueCount: number;
  totalExpectedAmount: number;
  totalPaidAmount: number;
  totalOverdueAmount: number;
}

interface PaymentSuccess {
  studentName: string;
  amountPaid: number;
  paidMonths: string[];
  remainingAmount: number;
}

const MONTHLY_FEE = 300;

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

function toFeeMonth(month: string) {
  return `${month}-01`;
}

function formatMonth(date: string, locale: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString(locale, {
    month: "long",
    year: "numeric",
  });
}

function changeMonth(month: string, amount: number) {
  const [year, monthNumber] = month.split("-").map(Number);
  const date = new Date(year, monthNumber - 1 + amount, 1);

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function formatCurrency(amount: number) {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export default function SuperAdminBatchFeesScreen({ batchId }: Props) {
  const { language, t } = useLanguage();
  const locale = language === "ur" ? "ur-PK" : "en-IN";
  const { showToast } = useToast();

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth);
  const [summary, setSummary] = useState<FeeSummary | null>(null);
  const [students, setStudents] = useState<FeeStudent[]>([]);
  const [overdueMonths, setOverdueMonths] = useState<
    Record<number, FeeMonth[]>
  >({});
  const [selectedStudent, setSelectedStudent] = useState<FeeStudent | null>(
    null,
  );
  const [paymentSuccess, setPaymentSuccess] = useState<PaymentSuccess | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const feeMonth = toFeeMonth(selectedMonth);

  useEffect(() => {
    let active = true;

    async function fetchFees() {
      try {
        setLoading(true);
        setError("");

        const [feeSummary, fees] = await Promise.all([
          apiRequest<FeeSummary>(
            `/api/fees/summary?feeMonth=${feeMonth}&batchId=${batchId}`,
          ),
          apiRequest<FeeResponse[]>(
            `/api/fees?feeMonth=${feeMonth}&batchId=${batchId}`,
          ),
        ]);

        const arrearsEntries = await Promise.all(
          fees.map(async (fee) => {
            const arrears = await apiRequest<FeeResponse[]>(
              `/api/fees/arrears?studentId=${fee.studentId}&feeMonth=${feeMonth}`,
            );

            return [
              fee.studentId,
              arrears.map((item) => ({
                id: item.id,
                feeMonth: item.feeMonth,
                label: formatMonth(item.feeMonth, locale),
              })),
            ] as const;
          }),
        );

        if (!active) return;

        const arrearsMap: Record<number, FeeMonth[]> =
          Object.fromEntries(arrearsEntries);

        setSummary(feeSummary);
        setOverdueMonths(arrearsMap);

        setStudents(
          fees.map((fee) => {
            const pendingMonths = arrearsMap[fee.studentId] ?? [];

            return {
              id: fee.studentId,
              rollNumber: `ST${String(fee.studentId).padStart(3, "0")}`,
              fullName: fee.studentName,
              status: pendingMonths.length === 0 ? "PAID" : "OVERDUE",
              overdueMonths: pendingMonths.length,
            };
          }),
        );
      } catch (err) {
        if (!active) return;

        setSummary(null);
        setStudents([]);
        setOverdueMonths({});
        setError(
          err instanceof Error ? err.message : "Failed to load batch fees.",
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    if (!batchId) {
      setError("Invalid batch.");
      setLoading(false);
      return;
    }

    void fetchFees();

    return () => {
      active = false;
    };
  }, [batchId, feeMonth, locale]);

  async function handleConfirmPayment(selectedMonths: FeeMonth[]) {
    if (!selectedStudent || selectedMonths.length === 0) return;

    try {
      const feeIds = selectedMonths.map((month) => month.id);

      if (feeIds.length === 1) {
        await apiRequest<void>("/api/fees/paid", {
          method: "PATCH",
          body: JSON.stringify({ feeId: feeIds[0] }),
        });
      } else {
        await apiRequest<void>("/api/fees/paid/bulk", {
          method: "PATCH",
          body: JSON.stringify({ feeIds }),
        });
      }

      const studentId = selectedStudent.id;

      const remainingMonths = (overdueMonths[studentId] ?? []).filter(
        (month) => !feeIds.includes(month.id),
      );

      setOverdueMonths((current) => ({
        ...current,
        [studentId]: remainingMonths,
      }));

      setStudents((current) =>
        current.map((student) =>
          student.id === studentId
            ? {
                ...student,
                status: remainingMonths.length === 0 ? "PAID" : "OVERDUE",
                overdueMonths: remainingMonths.length,
              }
            : student,
        ),
      );

      setPaymentSuccess({
        studentName: selectedStudent.fullName,
        amountPaid: selectedMonths.length * MONTHLY_FEE,
        paidMonths: selectedMonths.map((month) => month.label),
        remainingAmount: remainingMonths.length * MONTHLY_FEE,
      });

      showToast({
        variant: "success",
        title: "Payment recorded",
        description: `${selectedStudent.fullName} · ${selectedMonths.length} month(s) marked paid.`,
      });

      setSelectedStudent(null);

      // Refresh the selected month's financial summary.
      try {
        const updatedSummary = await apiRequest<FeeSummary>(
          `/api/fees/summary?feeMonth=${feeMonth}&batchId=${batchId}`,
        );
        setSummary(updatedSummary);
      } catch {
        // Payment is already successful; keep the existing summary if refresh fails.
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to mark fees as paid.";
      setError(message);
      showToast({
        variant: "error",
        title: "Payment failed",
        description: message,
      });
      throw err instanceof Error ? err : new Error(message);
    }
  }

  const financialCards = summary
    ? [
        {
          label: t.overview.expectedRevenue,
          amount: summary.totalExpectedAmount,
          style: "border-emerald-100 bg-emerald-50 text-emerald-800",
        },
        {
          label: t.overview.collectedAmount,
          amount: summary.totalPaidAmount,
          style: "border-blue-100 bg-blue-50 text-blue-800",
        },
        {
          label: t.overview.outstandingAmount,
          amount: summary.totalOverdueAmount,
          style: "border-rose-100 bg-rose-50 text-rose-800",
        },
      ]
    : [];

  return (
    <div className="min-h-screen bg-background pb-24">
      <main className="fix space-y-5 py-4">
        <div>
          <Link
            href="/super-admin"
            className="text-sm font-medium text-primary"
          >
            <span className="inline-block rtl:rotate-180">←</span>{" "}
            {t.nav.overview}
          </Link>

          <h1 className="mt-3 text-xl font-bold text-text-primary">
            {t.feesPage.title}
          </h1>
          <p className="mt-1 text-xs text-text-muted">
            {t.overview.financialOverview}
          </p>
        </div>

        <section className="space-y-3">
          <div>
            <h2 className="text-base font-bold text-text-primary">
              {t.overview.financialOverview}
            </h2>
            <div className="mt-1 flex items-center gap-2">
              <p className="text-xs text-text-muted">
                {formatMonth(feeMonth, locale)}
              </p>
              {loading && summary && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
                  <Spinner size="xs" />
                  {t.common.updating}
                </span>
              )}
            </div>
          </div>

          {loading && !summary ? (
            <div
              role="status"
              aria-busy="true"
              aria-label={t.common.loading}
              className="grid grid-cols-2 gap-3"
            >
              <span className="sr-only">{t.common.loading}</span>
              {[1, 2, 3].map((item) => (
                <Skeleton key={item} className="h-24 rounded-xl" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {financialCards.map((card, index) => (
                <motion.div
                  key={card.label}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className={`rounded-xl border p-3 shadow-sm ${card.style}`}
                >
                  <p className="text-xs font-medium">{card.label}</p>
                  <p className="mt-3 text-lg font-bold">
                    {formatCurrency(card.amount)}
                  </p>
                </motion.div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-5">
          <div>
            <h2 className="text-lg font-bold text-text-primary">
              {t.feesPage.title}
            </h2>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold">{t.attendancePage.selectMonth}</p>
              </div>
              <span className="rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">
                ₹{MONTHLY_FEE}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label={t.overview.previousMonth}
                onClick={() => {
                  setSelectedStudent(null);
                  setSelectedMonth((month) => changeMonth(month, -1));
                }}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border text-xl transition hover:bg-surface-muted rtl:rotate-180"
              >
                ‹
              </button>

              <input
                type="month"
                value={selectedMonth}
                onChange={(event) => {
                  if (!event.target.value) return;
                  setSelectedStudent(null);
                  setSelectedMonth(event.target.value);
                }}
                className="h-11 min-w-0 flex-1 rounded-xl border border-border bg-surface px-3 text-sm font-semibold outline-none focus:border-primary"
              />

              <button
                type="button"
                aria-label={t.overview.nextMonth}
                onClick={() => {
                  setSelectedStudent(null);
                  setSelectedMonth((month) => changeMonth(month, 1));
                }}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border text-xl transition hover:bg-surface-muted rtl:rotate-180"
              >
                ›
              </button>
            </div>

            <p className="mt-3 text-center text-sm font-semibold text-primary">
              {formatMonth(feeMonth, locale)}
            </p>
          </div>
        </section>

        {error && (
          <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {loading ? (
          <DashboardSkeleton variant="fees" />
        ) : (
          <LoadingReveal>
            {!error && students.length === 0 && (
              <p className="py-8 text-center text-sm text-text-muted">
                {t.feesPage.noFeeRecords}
              </p>
            )}

            <FeesList students={students} onMarkPaid={setSelectedStudent} />
          </LoadingReveal>
        )}

        {selectedStudent && (
          <MarkPaidModal
            student={selectedStudent}
            overdueMonths={overdueMonths[selectedStudent.id] ?? []}
            onClose={() => setSelectedStudent(null)}
            onConfirm={handleConfirmPayment}
          />
        )}

        {paymentSuccess && (
          <PaymentSuccessModal
            {...paymentSuccess}
            onClose={() => setPaymentSuccess(null)}
          />
        )}
      </main>

      {/* <SuperAdminBottomNav batchId={batchId} activeItem="Fees" /> */}
    </div>
  );
}
