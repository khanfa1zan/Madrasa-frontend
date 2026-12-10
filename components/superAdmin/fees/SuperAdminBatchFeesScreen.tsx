"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { apiRequest } from "@/lib/api/api-client";

import FeesList, { type FeeStudent } from "@/components/teacher/fees/FeesList";
import MarkPaidModal, {
  type FeeMonth,
} from "@/components/teacher/fees/MarkPaidModal";
import PaymentSuccessModal from "@/components/teacher/fees/PaymentSuccessModal";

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

function formatMonth(date: string) {
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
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
  const pathname = usePathname();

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
                label: formatMonth(item.feeMonth),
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
  }, [batchId, feeMonth]);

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
      setError(
        err instanceof Error ? err.message : "Failed to mark fees as paid.",
      );
    }
  }

  const financialCards = summary
    ? [
        {
          label: "Expected Revenue",
          amount: summary.totalExpectedAmount,
          style: "border-emerald-100 bg-emerald-50 text-emerald-800",
        },
        {
          label: "Collected Amount",
          amount: summary.totalPaidAmount,
          style: "border-blue-100 bg-blue-50 text-blue-800",
        },
        {
          label: "Outstanding Amount",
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
            ← Back to Overview
          </Link>

          <h1 className="mt-3 text-xl font-bold text-text-primary">
            Batch Fees
          </h1>
          <p className="mt-1 text-xs text-text-muted">
            Financial summary and student fee records
          </p>
        </div>

        <section className="space-y-3">
          <div>
            <h2 className="text-base font-bold text-text-primary">
              Financial Summary
            </h2>
            <p className="mt-1 text-xs text-text-muted">
              {formatMonth(feeMonth)}
            </p>
          </div>

          {loading && !summary ? (
            <div className="grid grid-cols-2 gap-3">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-24 animate-pulse rounded-xl bg-surface-muted"
                />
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
              Fees Records
            </h2>
            <p className="mt-1 text-sm text-text-muted">
              Manage and track monthly student fees
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold">Fee month</p>
                <p className="mt-1 text-xs text-text-muted">
                  Select a month to view its fee records
                </p>
              </div>
              <span className="rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">
                ₹{MONTHLY_FEE} / month
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => {
                  setSelectedStudent(null);
                  setSelectedMonth((month) => changeMonth(month, -1));
                }}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border text-xl transition hover:bg-surface-muted"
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
                aria-label="Next month"
                onClick={() => {
                  setSelectedStudent(null);
                  setSelectedMonth((month) => changeMonth(month, 1));
                }}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border text-xl transition hover:bg-surface-muted"
              >
                ›
              </button>
            </div>

            <p className="mt-3 text-center text-sm font-semibold text-primary">
              {formatMonth(feeMonth)}
            </p>
          </div>
        </section>

        {error && (
          <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {loading ? (
          <div className="space-y-3 py-6">
            <div className="h-20 animate-pulse rounded-xl bg-surface-muted" />
            <div className="h-12 animate-pulse rounded-xl bg-surface-muted" />
            <div className="h-40 animate-pulse rounded-xl bg-surface-muted" />
          </div>
        ) : (
          <>
            {!error && students.length === 0 && (
              <p className="py-8 text-center text-sm text-text-muted">
                No fee records found for this batch and month.
              </p>
            )}

            <FeesList students={students} onMarkPaid={setSelectedStudent} />
          </>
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

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(0,0,0,0.05)] backdrop-blur">
        <div className="fix grid grid-cols-5 py-2">
          {navigation.map((item) => {
            const selected = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={
                  item.label === "Students"
                    ? `/super-admin/students?batchId=${batchId}`
                    : item.href
                }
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
