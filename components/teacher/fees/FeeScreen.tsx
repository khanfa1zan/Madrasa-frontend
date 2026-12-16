"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { apiRequest } from "@/lib/api/api-client";
import { DashboardSkeleton, LoadingReveal } from "@/components/ui/Skeleton";
import { useToast } from "@/providers/ToastProvider";
import { useLanguage } from "@/providers/LanguageProvider";

import FeesList, { type FeeStudent } from "@/components/teacher/fees/FeesList";
import MarkPaidModal, {
  type FeeMonth,
} from "@/components/teacher/fees/MarkPaidModal";
import PaymentSuccessModal from "@/components/teacher/fees/PaymentSuccessModal";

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

interface PaymentSuccess {
  studentName: string;
  amountPaid: number;
  paidMonths: string[];
  remainingAmount: number;
}

const MONTHLY_FEE = 300;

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

export default function FeesScreen() {
  const { language, t } = useLanguage();
  const locale = language === "ur" ? "ur-PK" : "en-IN";
  const searchParams = useSearchParams();
  const batchId = searchParams.get("batchId");
  const { showToast } = useToast();

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth);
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
    if (!batchId) {
      setStudents([]);
      setOverdueMonths({});
      setError("Please select a batch first.");
      setLoading(false);
      return;
    }

    let active = true;

    async function fetchFees() {
      try {
        setLoading(true);
        setError("");

        const fees = await apiRequest<FeeResponse[]>(
          `/api/fees?feeMonth=${feeMonth}&batchId=${batchId}`,
        );

        // Fetch arrears for every student, regardless of monthly status.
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

        setStudents([]);
        setOverdueMonths({});
        setError(err instanceof Error ? err.message : "Failed to load fees.");
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchFees();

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

  return (
    <section className="space-y-5">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-4"
      >
        <div>
          <h1 className="text-2xl font-semibold">{t.feesPage.title}</h1>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold">
                {t.attendancePage.selectMonth}
              </p>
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
      </motion.div>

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
    </section>
  );
}
