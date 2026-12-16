"use client";

import { useMemo, useState } from "react";
import type { FeeStudent } from "@/components/teacher/fees/FeesList";
import LoadingButton from "@/components/ui/LoadingButton";
import { useLanguage } from "@/providers/LanguageProvider";

export interface FeeMonth {
  id: number;
  feeMonth: string;
  label: string;
}

interface MarkPaidModalProps {
  student: FeeStudent;
  overdueMonths: FeeMonth[];
  onClose: () => void;
  onConfirm: (selectedMonths: FeeMonth[]) => Promise<void> | void;
}

const MONTHLY_FEE = 300;

export default function MarkPaidModal({
  student,
  overdueMonths,
  onClose,
  onConfirm,
}: MarkPaidModalProps) {
  const { t } = useLanguage();
  const [selectedMonths, setSelectedMonths] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const totalAmount = useMemo(
    () => selectedMonths.length * MONTHLY_FEE,
    [selectedMonths],
  );

  function toggleMonth(feeMonth: string) {
    if (submitting) return;

    setSelectedMonths((current) =>
      current.includes(feeMonth)
        ? current.filter((month) => month !== feeMonth)
        : [...current, feeMonth],
    );
  }

  async function handleConfirm() {
    if (selectedMonths.length === 0 || submitting) return;

    const monthsToPay = overdueMonths.filter((month) =>
      selectedMonths.includes(month.feeMonth),
    );

    try {
      setSubmitting(true);
      setError("");
      await onConfirm(monthsToPay);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to mark fees as paid.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
      onClick={() => !submitting && onClose()}
    >
      <div
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-surface p-5 sm:rounded-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-5 flex items-start justify-between">
          <div>
            <h2 className="text-lg font-bold">
              {t.feesPage.markFeesPaidTitle}
            </h2>
            <p className="mt-1 text-sm text-text-muted">
              {student.fullName} · {student.rollNumber}
            </p>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label={t.common.close}
            className="rounded-lg px-3 py-1 text-xl text-text-muted hover:bg-surface-muted disabled:opacity-50"
          >
            ×
          </button>
        </div>

        <div className="mb-5 rounded-xl bg-surface-muted p-4">
          <p className="text-sm font-medium text-text-secondary">
            {t.feesPage.selectOverdueMonths}
          </p>
          <p className="mt-1 text-xs text-text-muted">
            {t.feesPage.monthlyFee} ₹{MONTHLY_FEE}
          </p>

          <div className="mt-4 space-y-3">
            {overdueMonths.map((month) => (
              <label
                key={month.feeMonth}
                className="flex cursor-pointer items-center justify-between rounded-lg border border-border bg-surface p-3"
              >
                <span className="text-sm font-medium">{month.label}</span>

                <input
                  type="checkbox"
                  disabled={submitting}
                  checked={selectedMonths.includes(month.feeMonth)}
                  onChange={() => toggleMonth(month.feeMonth)}
                  className="h-4 w-4 accent-primary"
                />
              </label>
            ))}
          </div>
        </div>

        <div className="mb-5 rounded-xl border border-primary/20 bg-primary/5 p-4">
          <div className="flex justify-between text-sm text-text-secondary">
            <span>{t.feesPage.selectedMonths}</span>
            <span>{selectedMonths.length}</span>
          </div>

          <div className="mt-2 flex justify-between font-bold">
            <span>{t.feesPage.totalAmount}</span>
            <span className="text-primary">₹{totalAmount}</span>
          </div>
        </div>

        {error && (
          <p
            role="alert"
            className="mb-4 rounded-lg bg-red-50 p-3 text-xs text-red-600"
          >
            {error}
          </p>
        )}

        <div className="flex gap-3">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="flex-1 rounded-xl border border-border py-3 text-sm font-semibold disabled:opacity-50"
          >
            {t.common.cancel}
          </button>

          <LoadingButton
            type="button"
            isLoading={submitting}
            loadingText={t.common.submitting}
            disabled={selectedMonths.length === 0}
            onClick={handleConfirm}
            className="flex-1 rounded-xl bg-primary py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            {t.feesPage.confirmPayment}
          </LoadingButton>
        </div>
      </div>
    </div>
  );
}
