"use client";

import { useState, type FormEvent } from "react";
import LoadingButton from "@/components/ui/LoadingButton";
import { useLanguage } from "@/providers/LanguageProvider";

export interface AdminEditStudentData {
  id: number;
  fullName: string;
  address: string;
  parentWhatsApp: string;
  gender: "BOY" | "GIRL";
  batchId: number;
}

interface AdminEditStudentModalProps {
  student: AdminEditStudentData;
  onClose: () => void;
  onSubmit: (data: AdminEditStudentData) => Promise<void>;
}

export default function AdminEditStudentModal({
  student,
  onClose,
  onSubmit,
}: AdminEditStudentModalProps) {
  const { t } = useLanguage();
  const [fullName, setFullName] = useState(student.fullName);
  const [address, setAddress] = useState(student.address);
  const [parentWhatsApp, setParentWhatsApp] = useState(
    student.parentWhatsApp.startsWith("+91")
      ? student.parentWhatsApp.slice(3)
      : student.parentWhatsApp,
  );
  const [gender, setGender] = useState<"BOY" | "GIRL">(student.gender);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  const validName = fullName.trim().length >= 2;
  const validAddress = address.trim().length >= 5;
  const validPhone = /^[6-9]\d{9}$/.test(parentWhatsApp);

  const isFormValid = validName && validAddress && validPhone;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!isFormValid || isSaving) return;

    setError("");
    setIsSaving(true);

    try {
      await onSubmit({
        id: student.id,
        fullName: fullName.trim(),
        address: address.trim(),
        parentWhatsApp: `+91${parentWhatsApp}`,
        gender,
        batchId: student.batchId,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : t.studentsPage.failedUpdateStudent);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm"
      onClick={() => !isSaving && onClose()}
    >
      <div
        className="my-auto w-full max-w-md rounded-2xl bg-surface shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between bg-primary px-5 py-4 text-white">
          <div>
            <h2 className="text-lg font-semibold">{t.studentsPage.editModalTitle}</h2>
            <p className="mt-1 text-xs text-primary-light">
              {t.studentsPage.editModalSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="rounded-full px-2 py-1 text-xl hover:bg-white/10 disabled:opacity-50"
            aria-label={t.common.close}
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div>
            <label className="mb-1 block text-sm font-semibold">
              {t.studentsPage.fullNameLabel} *
            </label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              minLength={2}
              disabled={isSaving}
              className="w-full rounded-xl bg-surface-muted px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary"
            />
            {fullName.length > 0 && !validName && (
              <p className="mt-1 text-xs text-red-600">At least 2 characters required.</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold">
              {t.studentsPage.genderLabel} *
            </label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as "BOY" | "GIRL")}
              disabled={isSaving}
              className="w-full rounded-xl bg-surface-muted px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="BOY">{t.common.boy}</option>
              <option value="GIRL">{t.common.girl}</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold">
              {t.studentsPage.addressLabel} *
            </label>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
              minLength={5}
              disabled={isSaving}
              className="w-full resize-none rounded-xl bg-surface-muted px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary"
            />
            {address.length > 0 && !validAddress && (
              <p className="mt-1 text-xs text-red-600">At least 5 characters required.</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold">
              {t.studentsPage.parentWhatsappLabel} *
            </label>
            <div dir="ltr" className="flex overflow-hidden rounded-xl bg-surface-muted">
              <span className="flex items-center bg-border px-4 text-sm font-semibold">
                +91
              </span>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={parentWhatsApp}
                disabled={isSaving}
                onChange={(e) =>
                  setParentWhatsApp(e.target.value.replace(/\D/g, "").slice(0, 10))
                }
                className="min-w-0 flex-1 bg-transparent px-4 py-3 text-sm outline-none"
              />
            </div>
            {parentWhatsApp.length > 0 && !validPhone && (
              <p className="mt-1 text-xs text-red-600">Enter a valid 10-digit Indian mobile number.</p>
            )}
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="flex-1 rounded-xl border border-border py-3 text-sm font-semibold disabled:opacity-50"
            >
              {t.common.cancel}
            </button>

            <LoadingButton
              type="submit"
              isLoading={isSaving}
              loadingText={t.common.saving}
              disabled={!isFormValid}
              className="flex-1 rounded-xl bg-primary py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
            >
              {t.studentsPage.saveChangesButton}
            </LoadingButton>
          </div>
        </form>
      </div>
    </div>
  );
}
