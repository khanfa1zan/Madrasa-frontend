"use client";

import { useState } from "react";
import LoadingButton from "@/components/ui/LoadingButton";
import Spinner from "@/components/ui/Spinner";
import { useLanguage } from "@/providers/LanguageProvider";

export interface AddStudentData {
  fullName: string;
  address: string;
  parentWhatsApp: string;
  gender: "BOY" | "GIRL";
  photo: File;
  aadhaarFront: File;
  aadhaarBack: File;
  admissionDate?: string;
  feeRecords?: Array<{
    monthYear: string;
    isPaid: boolean;
  }>;
}

interface AddStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (
    data: AddStudentData,
    onProgress?: (statusText: string) => void,
  ) => Promise<void>;
}

function getIndiaToday(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date());
}

export default function AddStudentModal({
  isOpen,
  onClose,
  onSubmit,
}: AddStudentModalProps) {
  const { t } = useLanguage();

  const [fullName, setFullName] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [gender, setGender] = useState<"BOY" | "GIRL">("BOY");

  const [admissionDate, setAdmissionDate] = useState(getIndiaToday());

  const [feeRecords, setFeeRecords] = useState<
    Array<{ monthYear: string; isPaid: boolean }>
  >([]);

  const [photo, setPhoto] = useState<File | null>(null);
  const [aadhaarFront, setAadhaarFront] = useState<File | null>(null);
  const [aadhaarBack, setAadhaarBack] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState("");

  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [progressLabel, setProgressLabel] = useState("");

  if (!isOpen) return null;

  // Generate historical fee records only.
  function generateFeeRecords(dateString: string): void {
    if (!dateString) {
      setFeeRecords([]);
      return;
    }

    const [admissionYear, admissionMonth] = dateString.split("-").map(Number);

    const [currentYear, currentMonth] = getIndiaToday().split("-").map(Number);

    const months: Array<{ monthYear: string; isPaid: boolean }> = [];

    let tempDate = new Date(admissionYear, admissionMonth - 1, 1);

    const currentDate = new Date(currentYear, currentMonth - 1, 1);

    while (tempDate < currentDate) {
      const year = tempDate.getFullYear();
      const month = String(tempDate.getMonth() + 1).padStart(2, "0");

      months.push({
        monthYear: `${year}-${month}`,
        isPaid: false,
      });

      tempDate.setMonth(tempDate.getMonth() + 1);
    }

    setFeeRecords(months);
  }

  function handleAdmissionDateChange(dateString: string): void {
    setAdmissionDate(dateString);
    generateFeeRecords(dateString);
  }

  function handleFeeRecordToggle(monthYear: string): void {
    setFeeRecords((prev) =>
      prev.map((record) =>
        record.monthYear === monthYear
          ? { ...record, isPaid: !record.isPaid }
          : record,
      ),
    );
  }

  function handlePhotoChange(file?: File) {
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setError("Photo must be smaller than 5MB.");
      return;
    }

    setError("");
    setPhoto(file);
    setPhotoPreview(URL.createObjectURL(file));
  }

  function handleDocumentChange(
    file: File | undefined,
    side: "front" | "back",
  ) {
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      setError("Each Aadhaar document must be smaller than 10MB.");
      return;
    }

    setError("");

    if (side === "front") {
      setAadhaarFront(file);
    } else {
      setAadhaarBack(file);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) return;

    setError("");

    if (!photo || !aadhaarFront || !aadhaarBack) {
      setError("Please upload the student photo and both Aadhaar sides.");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(phone)) {
      setError("Enter a valid 10-digit Indian mobile number.");
      return;
    }

    if (admissionDate > getIndiaToday()) {
      setError("Admission date cannot be in the future.");
      return;
    }

    try {
      setIsSubmitting(true);
      setProgressLabel("Creating student...");

      await onSubmit(
        {
          fullName: fullName.trim(),
          address: address.trim(),
          parentWhatsApp: `+91${phone}`,
          gender,
          photo,
          aadhaarFront,
          aadhaarBack,
          admissionDate,
          feeRecords: feeRecords.length > 0 ? feeRecords : undefined,
        },
        (statusText) => setProgressLabel(statusText),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add student.");
    } finally {
      setIsSubmitting(false);
      setProgressLabel("");
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm"
      onClick={() => !isSubmitting && onClose()}
    >
      <div
        className="my-auto flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-xl bg-surface shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between bg-primary px-5 py-4 text-white">
          <div>
            <h2 className="text-lg font-semibold">
              {t.studentsPage.addModalTitle}
            </h2>
            <p className="mt-1 text-xs text-primary-light">
              {t.studentsPage.addModalSubtitle}
            </p>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="rounded-full px-2 py-1 text-xl hover:bg-white/10 disabled:opacity-50"
            aria-label={t.common.close}
          >
            ×
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 overflow-y-auto p-5">
          {/* Student Photo */}
          <div>
            <label className="mb-2 block text-sm font-semibold">
              {t.studentsPage.studentPhotoRequired}
            </label>

            <label className="flex cursor-pointer items-center gap-4 rounded-xl bg-surface-muted p-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-light text-primary">
                {photoPreview ? (
                  <img
                    src={photoPreview}
                    alt="Student preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="text-2xl">+</span>
                )}
              </div>

              <div>
                <p className="text-sm font-semibold text-primary">
                  {t.studentsPage.uploadStudentPhoto}
                </p>
                <p className="mt-1 text-xs text-text-muted">
                  {t.studentsPage.photoHint}
                </p>
              </div>

              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => handlePhotoChange(event.target.files?.[0])}
              />
            </label>
          </div>

          {/* Aadhaar Documents */}
          <div>
            <label className="mb-2 block text-sm font-semibold">
              {t.studentsPage.aadhaarRequired}
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="cursor-pointer rounded-xl bg-surface-muted p-4 text-center">
                <p className="text-sm font-semibold text-primary">
                  {t.studentsPage.frontSide}
                </p>
                <p className="mt-2 truncate text-xs text-text-muted">
                  {aadhaarFront?.name || t.studentsPage.chooseFile}
                </p>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  className="hidden"
                  onChange={(event) =>
                    handleDocumentChange(event.target.files?.[0], "front")
                  }
                />
              </label>

              <label className="cursor-pointer rounded-xl bg-surface-muted p-4 text-center">
                <p className="text-sm font-semibold text-primary">
                  {t.studentsPage.backSide}
                </p>
                <p className="mt-2 truncate text-xs text-text-muted">
                  {aadhaarBack?.name || t.studentsPage.chooseFile}
                </p>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  className="hidden"
                  onChange={(event) =>
                    handleDocumentChange(event.target.files?.[0], "back")
                  }
                />
              </label>
            </div>

            <p className="mt-2 text-xs text-text-muted">
              {t.studentsPage.aadhaarHint}
            </p>
          </div>

          {/* Full Name */}
          <div>
            <label className="mb-2 block text-sm font-semibold">
              {t.studentsPage.fullNameRequired}
            </label>
            <input
              required
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder={t.studentsPage.enterFullName}
              className="w-full rounded-xl bg-surface-muted px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          {/* Gender */}
          <div>
            <label className="mb-2 block text-sm font-semibold">
              {t.studentsPage.genderRequired}
            </label>
            <select
              value={gender}
              onChange={(event) =>
                setGender(event.target.value as "BOY" | "GIRL")
              }
              className="w-full rounded-xl bg-surface-muted px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="BOY">{t.common.boy}</option>
              <option value="GIRL">{t.common.girl}</option>
            </select>
          </div>

          {/* Address */}
          <div>
            <label className="mb-2 block text-sm font-semibold">
              {t.studentsPage.addressRequired}
            </label>
            <textarea
              required
              rows={2}
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              placeholder={t.studentsPage.enterCompleteAddress}
              className="w-full resize-none rounded-xl bg-surface-muted px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          {/* Parent Phone */}
          <div>
            <label className="mb-2 block text-sm font-semibold">
              {t.studentsPage.parentWhatsappRequired}
            </label>

            <div
              dir="ltr"
              className="flex overflow-hidden rounded-xl bg-surface-muted"
            >
              <span className="flex items-center bg-border px-4 text-sm font-semibold">
                +91
              </span>

              <input
                required
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={phone}
                onChange={(event) =>
                  setPhone(event.target.value.replace(/\D/g, "").slice(0, 10))
                }
                placeholder="98765 43210"
                className="min-w-0 flex-1 bg-transparent px-4 py-3 text-sm outline-none"
              />
            </div>
          </div>

          {/* Admission Date */}
          <div>
            <label className="mb-2 block text-sm font-semibold">
              {t.studentsPage.admissionDateLabel}
            </label>

            <input
              type="date"
              required
              max={getIndiaToday()}
              value={admissionDate}
              onChange={(event) =>
                handleAdmissionDateChange(event.target.value)
              }
              className="w-full rounded-xl bg-surface-muted px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary"
            />

            <p className="mt-1 text-xs text-text-muted">
              {t.studentsPage.admissionDateHint}
            </p>
          </div>

          {/* Historical Fee Records */}
          {feeRecords.length > 0 && (
            <div className="space-y-3 rounded-xl border border-primary/15 bg-primary-light/20 p-4">
              <h3 className="text-sm font-semibold text-text-primary">
                {t.studentsPage.historicalFeeRecordsTitle}
              </h3>

              <div className="space-y-2">
                {feeRecords.map((record) => {
                  const [year, month] = record.monthYear.split("-");

                  const monthName = new Date(
                    Number(year),
                    Number(month) - 1,
                  ).toLocaleDateString("en-IN", {
                    month: "long",
                    year: "numeric",
                  });

                  return (
                    <div
                      key={record.monthYear}
                      className="flex items-center justify-between gap-3 rounded-lg bg-surface p-3"
                    >
                      <span className="text-sm font-medium text-text-primary">
                        {monthName}
                      </span>

                      <div className="flex gap-2">
                        <label className="flex cursor-pointer items-center gap-2">
                          <input
                            type="radio"
                            name={`fee-${record.monthYear}`}
                            checked={!record.isPaid}
                            onChange={() => {
                              setFeeRecords((prev) =>
                                prev.map((item) =>
                                  item.monthYear === record.monthYear
                                    ? { ...item, isPaid: false }
                                    : item,
                                ),
                              );
                            }}
                            className="h-4 w-4"
                          />
                          <span className="text-sm text-text-muted">
                            {t.studentsPage.unpaid}
                          </span>
                        </label>

                        <label className="flex cursor-pointer items-center gap-2">
                          <input
                            type="radio"
                            name={`fee-${record.monthYear}`}
                            checked={record.isPaid}
                            onChange={() => {
                              setFeeRecords((prev) =>
                                prev.map((item) =>
                                  item.monthYear === record.monthYear
                                    ? { ...item, isPaid: true }
                                    : item,
                                ),
                              );
                            }}
                            className="h-4 w-4"
                          />
                          <span className="text-sm text-text-muted">
                            {t.studentsPage.paid}
                          </span>
                        </label>
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="text-xs text-text-muted">
                {t.studentsPage.feeRecordsHint}
              </p>
            </div>
          )}

          {/* Progress */}
          {isSubmitting && progressLabel && (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center gap-2.5 rounded-xl border border-primary/20 bg-emerald-50/70 px-3.5 py-2.5 text-xs font-medium text-primary-dark"
            >
              <Spinner size="xs" />
              <span>{progressLabel}</span>
            </div>
          )}

          {/* Error */}
          {error && (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
              {error}
            </p>
          )}

          {/* Actions */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="rounded-xl bg-surface-muted py-3 text-sm font-semibold disabled:opacity-50"
            >
              {t.common.cancel}
            </button>

            <LoadingButton
              type="submit"
              isLoading={isSubmitting}
              loadingText={progressLabel || t.common.saving}
              className="rounded-xl bg-primary py-3 text-sm font-semibold text-white hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              {t.studentsPage.saveStudent}
            </LoadingButton>
          </div>

          <p className="text-center text-xs text-text-muted">
            {t.studentsPage.recordsPreservedNote}
          </p>
        </form>
      </div>
    </div>
  );
}
