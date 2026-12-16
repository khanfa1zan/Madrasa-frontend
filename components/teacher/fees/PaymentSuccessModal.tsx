
"use client";

import { useLanguage } from "@/providers/LanguageProvider";

interface PaymentSuccessModalProps {
  studentName: string;
  amountPaid: number;
  paidMonths: string[];
  remainingAmount: number;
  onClose: () => void;
}

export default function PaymentSuccessModal({
  studentName,
  amountPaid,
  paidMonths,
  remainingAmount,
  onClose,
}: PaymentSuccessModalProps) {
  const { language, t } = useLanguage();
  const locale = language === "ur" ? "ur-PK" : "en-IN";
  const paymentDate = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <div className="fixed inset-0 z-[110] flex items-end justify-center bg-black/50 sm:items-center sm:p-4">
      <div className="w-full max-w-md rounded-t-2xl bg-surface p-6 sm:rounded-2xl">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-3xl text-green-700">
          ✓
        </div>

        <div className="mt-4 text-center">
          <h2 className="text-xl font-bold">{t.feesPage.paymentSuccessTitle}</h2>
          <p className="mt-1 text-sm text-text-muted">
            {t.feesPage.feePaymentRecordedFor} {studentName}
          </p>
        </div>

        <div className="mt-6 rounded-xl bg-surface-muted p-4">
          <p className="text-center text-xs font-medium text-text-muted">
            {t.feesPage.amountReceived}
          </p>

          <p className="mt-1 text-center text-3xl font-bold text-primary">
            ₹{amountPaid}
          </p>

          <div className="mt-4 space-y-3 border-t border-border pt-4 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-text-muted">{t.feesPage.paymentDate}</span>
              <span className="font-medium">{paymentDate}</span>
            </div>

            <div>
              <p className="text-text-muted">{t.feesPage.paidMonths}</p>
              <p className="mt-1 font-medium">{paidMonths.join(", ")}</p>
            </div>

            <div className="flex justify-between gap-3 border-t border-border pt-3">
              <span className="text-text-muted">
                {t.feesPage.remainingOverdue}
              </span>
              <span className="font-semibold text-red-600">
                ₹{remainingAmount}
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-xl bg-primary py-3 text-sm font-semibold text-white"
        >
          {t.common.done}
        </button>
      </div>
    </div>
  );
}
