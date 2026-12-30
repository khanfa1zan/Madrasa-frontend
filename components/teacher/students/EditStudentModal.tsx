"use client";

import { useState } from "react";
import { X } from "lucide-react";
import LoadingButton from "@/components/ui/LoadingButton";
import type { Student } from "@/components/teacher/students/StudentScreen";
import { useLanguage } from "@/providers/LanguageProvider";

interface EditStudentModalProps {
  student: Student | null;
  onClose: () => void;
  onSave: (updatedStudent: Student) => Promise<void>;
}

/** Extracts the 10-digit local Indian mobile number without any country code prefix. */
function extractLocalIndianMobile(rawPhone: string): string {
  let digits = rawPhone.replace(/\D/g, "");

  while (digits.length > 10 && digits.startsWith("91")) {
    digits = digits.slice(2);
  }

  if (digits.length === 11 && digits.startsWith("0")) {
    digits = digits.slice(1);
  }

  return digits.slice(-10);
}

function EditStudentForm({
  student,
  onClose,
  onSave,
}: {
  student: Student;
  onClose: () => void;
  onSave: (updatedStudent: Student) => Promise<void>;
}) {
  const { t } = useLanguage();

  const [formNumber, setFormNumber] = useState(student.formNumber);
  const [fullName, setFullName] = useState(student.fullName);
  const [address, setAddress] = useState(student.address);
  const [phone, setPhone] = useState(() =>
    extractLocalIndianMobile(student.parentWhatsApp),
  );
  const [gender, setGender] = useState<"BOY" | "GIRL">(student.gender);

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving) return;

    if (!formNumber.trim() || formNumber.trim().length > 50) {
      setError("Form number is required (maximum 50 characters).");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(phone)) {
      setError("Enter a valid 10-digit Indian mobile number.");
      return;
    }

    if (!fullName.trim() || !address.trim()) {
      setError("Name and address are required.");
      return;
    }

    setError("");
    setSaving(true);

    try {
      await onSave({
        ...student,
        formNumber: formNumber.trim(),
        fullName: fullName.trim(),
        address: address.trim(),
        parentWhatsApp: `+91${phone}`,
        gender,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update student.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={() => !saving && onClose()}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-xl bg-surface shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between bg-primary px-5 py-4 text-white">
          <div>
            <h2 className="text-lg font-semibold">
              {t.studentsPage.editModalTitle}
            </h2>
            <p className="mt-1 text-xs text-primary-light">
              {t.studentsPage.editModalSubtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label={t.common.close}
            className="rounded-full p-1 transition hover:bg-white/10 disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="max-h-[75vh] space-y-4 overflow-y-auto p-5"
        >
          {/* Form Number */}
          <div>
            <label className="mb-2 block text-sm font-semibold">
              Form Number *
            </label>
            <input
              required
              maxLength={50}
              value={formNumber}
              onChange={(event) => setFormNumber(event.target.value)}
              placeholder="Enter unique form number"
              disabled={saving}
              className="w-full rounded-xl bg-surface-muted px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          {/* Full Name */}
          <div>
            <label className="mb-2 block text-sm font-semibold">
              {t.studentsPage.fullNameLabel}
            </label>
            <input
              required
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              disabled={saving}
              className="w-full rounded-xl bg-surface-muted px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          {/* Gender */}
          <div>
            <label className="mb-2 block text-sm font-semibold">
              {t.studentsPage.genderLabel}
            </label>
            <select
              value={gender}
              onChange={(event) =>
                setGender(event.target.value as "BOY" | "GIRL")
              }
              disabled={saving}
              className="w-full rounded-xl bg-surface-muted px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="BOY">{t.common.boy}</option>
              <option value="GIRL">{t.common.girl}</option>
            </select>
          </div>

          {/* Address */}
          <div>
            <label className="mb-2 block text-sm font-semibold">
              {t.studentsPage.addressLabel}
            </label>
            <textarea
              required
              rows={3}
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              disabled={saving}
              className="w-full resize-none rounded-xl bg-surface-muted px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          {/* Parent WhatsApp */}
          <div>
            <label className="mb-2 block text-sm font-semibold">
              {t.studentsPage.parentWhatsappLabel}
            </label>
            <div
              dir="ltr"
              className="flex overflow-hidden rounded-xl bg-surface-muted"
            >
              <span className="bg-border px-4 py-3 text-sm font-semibold">
                +91
              </span>
              <input
                required
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={phone}
                disabled={saving}
                onChange={(event) =>
                  setPhone(event.target.value.replace(/\D/g, "").slice(0, 10))
                }
                className="min-w-0 flex-1 bg-transparent px-4 py-3 text-sm outline-none"
              />
            </div>
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          {/* Actions */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl bg-surface-muted py-3 text-sm font-semibold disabled:opacity-50"
            >
              {t.common.cancel}
            </button>

            <LoadingButton
              type="submit"
              isLoading={saving}
              loadingText={t.common.updating}
              className="rounded-xl bg-primary py-3 text-sm font-semibold text-white hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              {t.common.saveChanges}
            </LoadingButton>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function EditStudentModal({
  student,
  onClose,
  onSave,
}: EditStudentModalProps) {
  if (!student) return null;

  return (
    <EditStudentForm
      key={`${student.id}-${student.formNumber}-${student.parentWhatsApp}-${student.fullName}`}
      student={student}
      onClose={onClose}
      onSave={onSave}
    />
  );
}
