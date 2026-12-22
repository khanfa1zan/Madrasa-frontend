"use client";

import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { apiRequest } from "@/lib/api/api-client";
import { DashboardSkeleton, LoadingReveal, Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/providers/ToastProvider";
import { useLanguage } from "@/providers/LanguageProvider";

import AdminFeesList, { type AdminFeeStudent } from "./AdminFeesList";
import AdminMarkPaidModal, { type AdminFeeMonth } from "./AdminMarkPaidModal";
import AdminPaymentSuccessModal from "./AdminPaymentSuccessModal";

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

interface Batch {
  id: number;
  batchName: string;
  startTime: string;
  endTime: string;
  active: boolean;
}

const MONTHLY_FEE = 300;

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

function formatTime(time: string): string {
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export default function AdminFeesScreen() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { showToast } = useToast();
  const { t, language } = useLanguage();

  const batchIdParam = searchParams.get("batchId");
  const batchId = batchIdParam ?? null;

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonth);
  const [students, setStudents] = useState<AdminFeeStudent[]>([]);
  const [overdueMonths, setOverdueMonths] = useState<Record<number, AdminFeeMonth[]>>({});
  const [selectedStudent, setSelectedStudent] = useState<AdminFeeStudent | null>(null);
  const [paymentSuccess, setPaymentSuccess] = useState<PaymentSuccess | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loadingBatches, setLoadingBatches] = useState(true);

  const feeMonth = toFeeMonth(selectedMonth);

  useEffect(() => {
    async function fetchBatches() {
      try {
        const response = await apiRequest<Batch[]>("/api/batches/active");
        setBatches(response);
      } catch {
        // silent
      } finally {
        setLoadingBatches(false);
      }
    }
    fetchBatches();
  }, []);

  useEffect(() => {
    if (!batchId) {
      setStudents([]);
      setOverdueMonths({});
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

        const arrearsMap: Record<number, AdminFeeMonth[]> = Object.fromEntries(arrearsEntries);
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
    return () => { active = false; };
  }, [batchId, feeMonth]);

  async function handleConfirmPayment(selectedFeeMonths: AdminFeeMonth[]) {
    if (!selectedStudent || selectedFeeMonths.length === 0) return;

    try {
      const feeIds = selectedFeeMonths.map((m) => m.id);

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
        (m) => !feeIds.includes(m.id),
      );

      setOverdueMonths((prev) => ({ ...prev, [studentId]: remainingMonths }));

      setStudents((prev) =>
        prev.map((s) =>
          s.id === studentId
            ? {
                ...s,
                status: remainingMonths.length === 0 ? "PAID" : "OVERDUE",
                overdueMonths: remainingMonths.length,
              }
            : s,
        ),
      );

      setPaymentSuccess({
        studentName: selectedStudent.fullName,
        amountPaid: selectedFeeMonths.length * MONTHLY_FEE,
        paidMonths: selectedFeeMonths.map((m) => m.label),
        remainingAmount: remainingMonths.length * MONTHLY_FEE,
      });

      showToast({
        variant: "success",
        title: t.feesPage.paymentRecordedToastTitle,
        description: `${selectedStudent.fullName} · ${selectedFeeMonths.length} month(s) marked paid.`,
      });

      setSelectedStudent(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to mark fees as paid.";
      setError(message);
      showToast({ variant: "error", title: t.feesPage.paymentFailedToastTitle, description: message });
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

        {/* Batch selector when no batch in URL */}
        {!batchId && (
          <div className="space-y-2">
            <label className="text-sm font-medium">{t.common.selectBatch}</label>
            {loadingBatches ? (
              <Skeleton className="h-12 w-full rounded-xl" />
            ) : batches.length === 0 ? (
              <p className="text-sm text-text-muted">{t.common.noActiveBatchesFound}</p>
            ) : (
              <select
                defaultValue=""
                onChange={(e) => {
                  const id = e.target.value;
                  if (id) router.replace(`/admin/fees?batchId=${id}`);
                }}
                className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm outline-none focus:border-primary"
              >
                <option value="" disabled>{t.common.selectBatch}</option>
                {batches.map((batch) => (
                  <option key={batch.id} value={batch.id}>
                    {batch.batchName} · {formatTime(batch.startTime)} – {formatTime(batch.endTime)}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        {batchId && (
          <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold">Select Month</p>
              </div>
              <span className="rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary">
                ₹{MONTHLY_FEE}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => {
                  setSelectedStudent(null);
                  setSelectedMonth((m) => changeMonth(m, -1));
                }}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border text-xl transition hover:bg-surface-muted"
              >
                ‹
              </button>

              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => {
                  if (!e.target.value) return;
                  setSelectedStudent(null);
                  setSelectedMonth(e.target.value);
                }}
                className="h-11 min-w-0 flex-1 rounded-xl border border-border bg-surface px-3 text-sm font-semibold outline-none focus:border-primary"
              />

              <button
                type="button"
                aria-label="Next month"
                onClick={() => {
                  setSelectedStudent(null);
                  setSelectedMonth((m) => changeMonth(m, 1));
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
        )}
      </motion.div>

      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {batchId && (
        loading ? (
          <DashboardSkeleton variant="fees" />
        ) : (
          <LoadingReveal>
            {!error && students.length === 0 && (
              <p className="py-8 text-center text-sm text-text-muted">No fee records found.</p>
            )}
            <AdminFeesList students={students} onMarkPaid={setSelectedStudent} />
          </LoadingReveal>
        )
      )}

      {selectedStudent && (
        <AdminMarkPaidModal
          student={selectedStudent}
          overdueMonths={overdueMonths[selectedStudent.id] ?? []}
          onClose={() => setSelectedStudent(null)}
          onConfirm={handleConfirmPayment}
        />
      )}

      {paymentSuccess && (
        <AdminPaymentSuccessModal
          {...paymentSuccess}
          onClose={() => setPaymentSuccess(null)}
        />
      )}
    </section>
  );
}
