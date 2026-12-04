
"use client";

import { useMemo, useState } from "react";
import type { FeeStudent } from "@/components/teacher/fees/FeesList";

export interface FeeMonth {
  feeMonth: string;
  label: string;
}

export type PaymentMethod =
  | "CASH"
  | "UPI"
  | "ONLINE_TRANSFER"
  | "CHEQUE";

interface MarkPaidModalProps {
  student: FeeStudent;
  overdueMonths: FeeMonth[];
  onClose: () => void;
  onConfirm: (selectedMonths: FeeMonth[], paymentMethod: PaymentMethod) => void;
}

const MONTHLY_FEE = 300;

const paymentMethods: {
  label: string;
  value: PaymentMethod;
}[] = [
  { label: "Cash at Madrasa", value: "CASH" },
  { label: "UPI", value: "UPI" },
  { label: "Online Transfer", value: "ONLINE_TRANSFER" },
  { label: "Cheque Deposit", value: "CHEQUE" },
];

export default function MarkPaidModal({
  student,
  overdueMonths,
  onClose,
  onConfirm,
}: MarkPaidModalProps) {
  const [selectedMonths, setSelectedMonths] = useState<string[]>([]);
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("CASH");

  const totalAmount = useMemo(
    () => selectedMonths.length * MONTHLY_FEE,
    [selectedMonths],
  );

  function toggleMonth(feeMonth: string) {
    setSelectedMonths((current) =>
      current.includes(feeMonth)
        ? current.filter((month) => month !== feeMonth)
        : [...current, feeMonth],
    );
  }

  function handleConfirm() {
    if (selectedMonths.length === 0) return;

    const monthsToPay = overdueMonths.filter((month) =>
      selectedMonths.includes(month.feeMonth),
    );

    onConfirm(monthsToPay, paymentMethod);
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/50 sm:items-center sm:p-4">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-surface p-5 sm:rounded-2xl">
        <div className="mb-5 flex items-start justify-between">
          <div>
            <h2 className="text-lg font-bold">
              Mark Fees as Paid
            </h2>
            <p className="mt-1 text-sm text-text-muted">
              {student.fullName} · {student.rollNumber}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg px-3 py-1 text-xl text-text-muted hover:bg-surface-muted"
          >
            ×
          </button>
        </div>

        <div className="mb-5 rounded-xl bg-surface-muted p-4">
          <p className="text-sm font-medium text-text-secondary">
            Select overdue months
          </p>
          <p className="mt-1 text-xs text-text-muted">
            Monthly fee: ₹{MONTHLY_FEE}
          </p>

          <div className="mt-4 space-y-3">
            {overdueMonths.map((month) => (
              <label
                key={month.feeMonth}
                className="flex cursor-pointer items-center justify-between rounded-lg border border-border bg-surface p-3"
              >
                <span className="text-sm font-medium">
                  {month.label}
                </span>

                <input
                  type="checkbox"
                  checked={selectedMonths.includes(month.feeMonth)}
                  onChange={() => toggleMonth(month.feeMonth)}
                  className="h-4 w-4 accent-primary"
                />
              </label>
            ))}
          </div>
        </div>

        <div className="mb-5">
          <label
            htmlFor="payment-method"
            className="mb-2 block text-sm font-semibold"
          >
            Payment method
          </label>

          <select
            id="payment-method"
            value={paymentMethod}
            onChange={(event) =>
              setPaymentMethod(event.target.value as PaymentMethod)
            }
            className="w-full rounded-xl border border-border bg-surface px-3 py-3 text-sm outline-none focus:border-primary"
          >
            {paymentMethods.map((method) => (
              <option key={method.value} value={method.value}>
                {method.label}
              </option>
            ))}
          </select>
        </div>

        <div className="mb-5 rounded-xl border border-primary/20 bg-primary/5 p-4">
          <div className="flex justify-between text-sm text-text-secondary">
            <span>Selected months</span>
            <span>{selectedMonths.length}</span>
          </div>

          <div className="mt-2 flex justify-between font-bold">
            <span>Total amount</span>
            <span className="text-primary">₹{totalAmount}</span>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-border py-3 text-sm font-semibold"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={selectedMonths.length === 0}
            onClick={handleConfirm}
            className="flex-1 rounded-xl bg-primary py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            Confirm Payment
          </button>
        </div>
      </div>
    </div>
  );
}
