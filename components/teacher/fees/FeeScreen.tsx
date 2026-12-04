
"use client";

import { useState } from "react";
import FeesList, {
  type FeeStudent,
} from "@/components/teacher/fees/FeesList";
import MarkPaidModal, {
  type FeeMonth,
  type PaymentMethod,
} from "@/components/teacher/fees/MarkPaidModal";
import PaymentSuccessModal from "@/components/teacher/fees/PaymentSuccessModal";

const initialStudents: FeeStudent[] = [
  {
    id: 1,
    rollNumber: "001",
    fullName: "Ahmed Khan",
    status: "PAID",
    overdueMonths: 0,
  },
  {
    id: 2,
    rollNumber: "002",
    fullName: "Mohammed Ali",
    status: "OVERDUE",
    overdueMonths: 3,
  },
  {
    id: 3,
    rollNumber: "003",
    fullName: "Ayesha Shaikh",
    status: "OVERDUE",
    overdueMonths: 2,
  },
  {
    id: 4,
    rollNumber: "004",
    fullName: "Yusuf Patel",
    status: "PAID",
    overdueMonths: 0,
  },
  {
    id: 5,
    rollNumber: "005",
    fullName: "Fatima Ansari",
    status: "OVERDUE",
    overdueMonths: 1,
  },
];

const sampleMonths: Record<number, FeeMonth[]> = {
  2: [
    { feeMonth: "2026-10-01", label: "October 2026" },
    { feeMonth: "2026-11-01", label: "November 2026" },
    { feeMonth: "2026-12-01", label: "December 2026" },
  ],
  3: [
    { feeMonth: "2026-11-01", label: "November 2026" },
    { feeMonth: "2026-12-01", label: "December 2026" },
  ],
  5: [
    { feeMonth: "2026-12-01", label: "December 2026" },
  ],
};

const MONTHLY_FEE = 300;

interface PaymentSuccess {
  studentName: string;
  amountPaid: number;
  paidMonths: string[];
  remainingAmount: number;
}

export default function FeesScreen() {
  const [students, setStudents] = useState(initialStudents);
  const [selectedStudent, setSelectedStudent] =
    useState<FeeStudent | null>(null);
  const [paymentSuccess, setPaymentSuccess] =
    useState<PaymentSuccess | null>(null);

  const [overdueMonths, setOverdueMonths] =
    useState(sampleMonths);

  function handleConfirmPayment(
    selectedMonths: FeeMonth[],
    _paymentMethod: PaymentMethod,
  ) {
    if (!selectedStudent) return;

    const studentId = selectedStudent.id;
    const remainingMonths = (overdueMonths[studentId] ?? []).filter(
      (month) =>
        !selectedMonths.some(
          (selected) => selected.feeMonth === month.feeMonth,
        ),
    );

    const amountPaid = selectedMonths.length * MONTHLY_FEE;

    setOverdueMonths((current) => ({
      ...current,
      [studentId]: remainingMonths,
    }));

    setStudents((current) =>
      current.map((student) =>
        student.id === studentId
          ? {
              ...student,
              status:
                remainingMonths.length === 0 ? "PAID" : "OVERDUE",
              overdueMonths: remainingMonths.length,
            }
          : student,
      ),
    );

    setPaymentSuccess({
      studentName: selectedStudent.fullName,
      amountPaid,
      paidMonths: selectedMonths.map((month) => month.label),
      remainingAmount: remainingMonths.length * MONTHLY_FEE,
    });

    setSelectedStudent(null);
  }

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">
          Fees Records
        </h1>
        <p className="mt-1 text-sm text-text-muted">
          Batch 3 · December 2026
        </p>
      </div>

      <FeesList
        students={students}
        onMarkPaid={setSelectedStudent}
      />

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
