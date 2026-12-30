"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import LoadingButton from "@/components/ui/LoadingButton";
import Spinner from "@/components/ui/Spinner";
import { useLanguage } from "@/providers/LanguageProvider";

export interface AddStudentData {
  formNumber: string;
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

const PHOTO_TYPES = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
};

const DOCUMENT_TYPES = {
  ...PHOTO_TYPES,
  "application/pdf": [".pdf"],
};

function validateFile(
  file: File,
  allowedTypes: Record<string, string[]>,
): string | null {
  const extension = `.${file.name.split(".").pop()?.toLowerCase()}`;
  const allowedExtensions = Object.values(allowedTypes).flat();

  if (!allowedExtensions.includes(extension)) {
    return (
      "Unsupported file format. Please select JPG, JPEG or PNG" +
      (allowedTypes["application/pdf"] ? " or PDF." : ".")
    );
  }

  const expectedMime = Object.entries(allowedTypes).find(([, extensions]) =>
    extensions.includes(extension),
  )?.[0];

  if (file.type && file.type !== expectedMime) {
    return "The selected file format is invalid. Please choose a valid file.";
  }

  return null;
}

export default function AddStudentModal({
  isOpen,
  onClose,
  onSubmit,
}: AddStudentModalProps) {
  const { t } = useLanguage();

  const [formNumber, setFormNumber] = useState("");
  const [fullName, setFullName] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [gender, setGender] = useState<"BOY" | "GIRL">("BOY");

  const [admissionDate, setAdmissionDate] = useState(getIndiaToday());

  const [feeRecords, setFeeRecords] = useState<
    Array<{ monthYear: string; isPaid: boolean | null }>
  >([]);

  const [photo, setPhoto] = useState<File | null>(null);
  const [aadhaarFront, setAadhaarFront] = useState<File | null>(null);
  const [aadhaarBack, setAadhaarBack] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState("");

  const [photoError, setPhotoError] = useState("");
  const [frontError, setFrontError] = useState("");
  const [backError, setBackError] = useState("");
  const [error, setError] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [progressLabel, setProgressLabel] = useState("");
  const photoPreviewRef = useRef("");

  useEffect(() => {
    return () => {
      if (photoPreviewRef.current) {
        URL.revokeObjectURL(photoPreviewRef.current);
      }
    };
  }, []);

  if (!isOpen) return null;

  function resetFormState(): void {
    if (photoPreviewRef.current) {
      URL.revokeObjectURL(photoPreviewRef.current);
      photoPreviewRef.current = "";
    }
    setFormNumber("");
    setFullName("");
    setAddress("");
    setPhone("");
    setGender("BOY");
    setAdmissionDate(getIndiaToday());
    setFeeRecords([]);
    setPhoto(null);
    setAadhaarFront(null);
    setAadhaarBack(null);
    setPhotoPreview("");
    setPhotoError("");
    setFrontError("");
    setBackError("");
    setError("");
    setProgressLabel("");
  }

  function generateFeeRecords(dateString: string): void {
    if (!dateString) {
      setFeeRecords([]);
      return;
    }

    const [admissionYear, admissionMonth] = dateString.split("-").map(Number);
    const [currentYear, currentMonth] = getIndiaToday().split("-").map(Number);

    const months: Array<{ monthYear: string; isPaid: boolean | null }> = [];

    const tempDate = new Date(admissionYear, admissionMonth - 1, 1);
    const currentDate = new Date(currentYear, currentMonth - 1, 1);

    while (tempDate < currentDate) {
      months.push({
        monthYear: `${tempDate.getFullYear()}-${String(
          tempDate.getMonth() + 1,
        ).padStart(2, "0")}`,
        isPaid: null,
      });

      tempDate.setMonth(tempDate.getMonth() + 1);
    }

    setFeeRecords(months);
  }

  function handleAdmissionDateChange(dateString: string): void {
    setAdmissionDate(dateString);
    generateFeeRecords(dateString);
  }

  function handlePhotoChange(file?: File): void {
    if (!file) return;

    const formatError = validateFile(file, PHOTO_TYPES);

    if (formatError) {
      setPhotoError(formatError);
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setPhotoError("Student photo must be smaller than 5 MB.");
      return;
    }

    if (photoPreviewRef.current) {
      URL.revokeObjectURL(photoPreviewRef.current);
    }
    const nextPreview = URL.createObjectURL(file);
    photoPreviewRef.current = nextPreview;
    setPhoto(file);
    setPhotoError("");
    setPhotoPreview(nextPreview);
    setError("");
  }

  function handleDocumentChange(
    file: File | undefined,
    side: "front" | "back",
  ): void {
    if (!file) return;

    const formatError = validateFile(file, DOCUMENT_TYPES);

    if (formatError) {
      if (side === "front") {
        setFrontError(formatError);
      } else {
        setBackError(formatError);
      }
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      const message = "Each Aadhaar document must be smaller than 10 MB.";

      if (side === "front") {
        setFrontError(message);
      } else {
        setBackError(message);
      }
      return;
    }

    if (side === "front") {
      setAadhaarFront(file);
      setFrontError("");
    } else {
      setAadhaarBack(file);
      setBackError("");
    }

    setError("");
  }

  const validFormNumber =
    formNumber.trim().length >= 1 && formNumber.trim().length <= 50;
  const validName = fullName.trim().length >= 2;
  const validAddress = address.trim().length >= 5;
  const validPhone = /^[6-9]\d{9}$/.test(phone);
  const validAdmissionDate =
    /^\d{4}-\d{2}-\d{2}$/.test(admissionDate) &&
    admissionDate <= getIndiaToday();

  const isFormValid =
    validFormNumber &&
    validName &&
    validAddress &&
    validPhone &&
    validAdmissionDate &&
    !!photo &&
    !!aadhaarFront &&
    !!aadhaarBack &&
    !photoError &&
    !frontError &&
    !backError;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (
      isSubmitting ||
      !isFormValid ||
      !photo ||
      !aadhaarFront ||
      !aadhaarBack
    ) {
      return;
    }

    setError("");

    try {
      setIsSubmitting(true);
      setProgressLabel("Creating student...");

      await onSubmit(
        {
          formNumber: formNumber.trim(),
          fullName: fullName.trim(),
          address: address.trim(),
          parentWhatsApp: `+91${phone}`,
          gender,
          photo,
          aadhaarFront,
          aadhaarBack,
          admissionDate,
          feeRecords: feeRecords.map((record) => ({
            monthYear: record.monthYear,
            isPaid: record.isPaid === true,
          })),
        },
        (statusText) => setProgressLabel(statusText),
      );

      resetFormState();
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
                  JPG, JPEG or PNG · Maximum 5 MB
                </p>
              </div>

              <input
                type="file"
                accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                className="hidden"
                disabled={isSubmitting}
                onChange={(event) => {
                  handlePhotoChange(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
            </label>

            {photoError && (
              <p className="mt-2 text-xs text-red-600">{photoError}</p>
            )}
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
                  accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                  className="hidden"
                  disabled={isSubmitting}
                  onChange={(event) => {
                    handleDocumentChange(event.target.files?.[0], "front");
                    event.target.value = "";
                  }}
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
                  accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
                  className="hidden"
                  disabled={isSubmitting}
                  onChange={(event) => {
                    handleDocumentChange(event.target.files?.[0], "back");
                    event.target.value = "";
                  }}
                />
              </label>
            </div>

            {frontError && (
              <p className="mt-2 text-xs text-red-600">{frontError}</p>
            )}
            {backError && (
              <p className="mt-2 text-xs text-red-600">{backError}</p>
            )}

            <p className="mt-2 text-xs text-text-muted">
              JPG, JPEG, PNG or PDF · Maximum 10 MB each
            </p>
          </div>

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
              disabled={isSubmitting}
              className="w-full rounded-xl bg-surface-muted px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          {/* Full Name */}
          <div>
            <label className="mb-2 block text-sm font-semibold">
              {t.studentsPage.fullNameRequired}
            </label>
            <input
              required
              minLength={2}
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder={t.studentsPage.enterFullName}
              disabled={isSubmitting}
              className="w-full rounded-xl bg-surface-muted px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary"
            />
            {fullName.length > 0 && !validName && (
              <p className="mt-1 text-xs text-red-600">
                Enter a name with at least 2 characters.
              </p>
            )}
          </div>

          {/* Gender */}
          <div>
            <label className="mb-2 block text-sm font-semibold">
              {t.studentsPage.genderRequired}
            </label>
            <select
              value={gender}
              disabled={isSubmitting}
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
              minLength={5}
              rows={2}
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              placeholder={t.studentsPage.enterCompleteAddress}
              disabled={isSubmitting}
              className="w-full resize-none rounded-xl bg-surface-muted px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary"
            />
            {address.length > 0 && !validAddress && (
              <p className="mt-1 text-xs text-red-600">
                Enter a complete address with at least 5 characters.
              </p>
            )}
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
                disabled={isSubmitting}
                onChange={(event) =>
                  setPhone(event.target.value.replace(/\D/g, "").slice(0, 10))
                }
                placeholder="98765 43210"
                className="min-w-0 flex-1 bg-transparent px-4 py-3 text-sm outline-none"
              />
            </div>

            {phone.length > 0 && !validPhone && (
              <p className="mt-1 text-xs text-red-600">
                Enter a valid 10-digit Indian mobile number.
              </p>
            )}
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
              disabled={isSubmitting}
              onChange={(event) =>
                handleAdmissionDateChange(event.target.value)
              }
              className="w-full rounded-xl bg-surface-muted px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary"
            />

            {!validAdmissionDate && (
              <p className="mt-1 text-xs text-red-600">
                Select a valid admission date that is not in the future.
              </p>
            )}

            <p className="mt-1 text-xs text-text-muted">
              {t.studentsPage.admissionDateHint}
            </p>
          </div>

          {/* Historical Fees */}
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
                            checked={record.isPaid === false}
                            disabled={isSubmitting}
                            onChange={() =>
                              setFeeRecords((prev) =>
                                prev.map((item) =>
                                  item.monthYear === record.monthYear
                                    ? { ...item, isPaid: false }
                                    : item,
                                ),
                              )
                            }
                            className="h-4 w-4 accent-primary"
                          />
                          <span className="text-sm text-text-muted">
                            {t.studentsPage.unpaid}
                          </span>
                        </label>

                        <label className="flex cursor-pointer items-center gap-2">
                          <input
                            type="radio"
                            name={`fee-${record.monthYear}`}
                            checked={record.isPaid === true}
                            disabled={isSubmitting}
                            onChange={() =>
                              setFeeRecords((prev) =>
                                prev.map((item) =>
                                  item.monthYear === record.monthYear
                                    ? { ...item, isPaid: true }
                                    : item,
                                ),
                              )
                            }
                            className="h-4 w-4 accent-primary"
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
              disabled={!isFormValid || isSubmitting}
              isLoading={isSubmitting}
              loadingText={progressLabel || t.common.saving}
              className="rounded-xl bg-primary py-3 text-sm font-semibold text-white hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-40"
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
