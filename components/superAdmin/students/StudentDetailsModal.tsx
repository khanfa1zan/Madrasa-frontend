"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Calendar,
  FileText,
  IdCard,
  MapPin,
  Maximize2,
  Phone,
  QrCode,
  ShieldCheck,
  User,
  Users,
  X,
} from "lucide-react";
import { apiRequest, ApiError } from "@/lib/api/api-client";
import type { Student } from "@/components/teacher/students/StudentScreen";
import StudentPhotoAvatar from "@/components/teacher/students/StudentPhotoAvatar";
import { Skeleton } from "@/components/ui/Skeleton";
import { useLanguage } from "@/providers/LanguageProvider";

interface DownloadUrlResponse {
  downloadUrl: string;
  contentType?: string;
  expiresInSeconds?: number;
}

interface DocumentState {
  status: "loading" | "ready" | "missing" | "error";
  url: string | null;
  contentType: string;
}

interface StudentDetailsModalProps {
  student: Student | null;
  batchName?: string;
  onClose: () => void;
}

const INITIAL_DOC_STATE: DocumentState = {
  status: "loading",
  url: null,
  contentType: "",
};

function formatDate(dateString: string | undefined, language: string): string {
  if (!dateString) return "";
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) return dateString;
  return parsed.toLocaleDateString(language === "ur" ? "ur-PK" : "en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function StudentDetailsModal({
  student,
  batchName,
  onClose,
}: StudentDetailsModalProps) {
  const { language, t } = useLanguage();
  const shouldReduceMotion = useReducedMotion();

  const [frontDoc, setFrontDoc] = useState<DocumentState>(INITIAL_DOC_STATE);
  const [backDoc, setBackDoc] = useState<DocumentState>(INITIAL_DOC_STATE);
  const [enlargedDoc, setEnlargedDoc] = useState<{
    title: string;
    url: string;
  } | null>(null);

  useEffect(() => {
    if (!student) return;

    let active = true;
    const targetStudentId = student.id;

    async function loadDocument(
      fileType: "AADHAR_FRONT" | "AADHAR_BACK",
      setter: (state: DocumentState) => void,
    ) {
      setter({ status: "loading", url: null, contentType: "" });

      try {
        const res = await apiRequest<DownloadUrlResponse>(
          `/api/students/files/${targetStudentId}/${fileType}/download-url`,
        );

        if (!active) return;

        if (!res?.downloadUrl) {
          setter({ status: "missing", url: null, contentType: "" });
          return;
        }

        setter({
          status: "ready",
          url: res.downloadUrl,
          contentType: res.contentType ?? "",
        });
      } catch (err) {
        if (!active) return;

        if (err instanceof ApiError && err.status === 404) {
          setter({ status: "missing", url: null, contentType: "" });
          return;
        }

        setter({ status: "error", url: null, contentType: "" });
      }
    }

    setEnlargedDoc(null);
    void loadDocument("AADHAR_FRONT", setFrontDoc);
    void loadDocument("AADHAR_BACK", setBackDoc);

    return () => {
      active = false;
    };
  }, [student]);

  useEffect(() => {
    if (!student) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (enlargedDoc) {
        setEnlargedDoc(null);
      } else {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [student, enlargedDoc, onClose]);

  if (!student) return null;

  const isGirl = student.gender === "GIRL";
  const resolvedBatch =
    batchName ||
    (student.batchId
      ? `${t.studentsPage.batchHashPrefix}${student.batchId}`
      : t.common.notAvailable);

  const admissionDateFormatted = student.createdAt
    ? formatDate(student.createdAt, language)
    : t.studentsPage.notRecorded;

  const renderDocumentCard = (
    title: string,
    docState: DocumentState,
  ) => {
    const isPdf = docState.contentType.toLowerCase().includes("pdf");

    return (
      <div className="overflow-hidden rounded-xl border border-border bg-surface">
        <div className="flex items-center justify-between border-b border-border bg-surface-muted/70 px-3 py-2">
          <span className="text-xs font-semibold text-text-primary">
            {title}
          </span>
          {docState.status === "ready" && docState.url && !isPdf && (
            <button
              type="button"
              onClick={() =>
                setEnlargedDoc({ title, url: docState.url as string })
              }
              className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
            >
              <Maximize2 size={12} />
              {t.common.enlarge}
            </button>
          )}
        </div>

        <div className="p-3">
          {docState.status === "loading" && (
            <div className="space-y-2">
              <Skeleton className="aspect-[16/10] w-full rounded-lg" />
              <p className="text-center text-[11px] text-text-muted">
                {t.studentsPage.loadingDocument}
              </p>
            </div>
          )}

          {docState.status === "missing" && (
            <div className="flex aspect-[16/10] flex-col items-center justify-center rounded-lg border border-dashed border-border bg-surface-muted/40 px-3 text-center">
              <IdCard size={24} className="text-text-muted/60" />
              <p className="mt-2 text-xs text-text-muted">
                {t.studentsPage.documentMissing}
              </p>
            </div>
          )}

          {docState.status === "error" && (
            <div className="flex aspect-[16/10] flex-col items-center justify-center rounded-lg border border-dashed border-red-200 bg-red-50/40 px-3 text-center">
              <IdCard size={24} className="text-red-400" />
              <p className="mt-2 text-xs text-red-600">
                {t.studentsPage.documentLoadError}
              </p>
            </div>
          )}

          {docState.status === "ready" && docState.url && isPdf && (
            <div className="flex aspect-[16/10] flex-col items-center justify-center gap-2 rounded-lg border border-border bg-surface-muted/40 px-3 text-center">
              <FileText size={28} className="text-primary" />
              <a
                href={docState.url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-primary-dark"
              >
                {t.studentsPage.openPdfDocument}
              </a>
            </div>
          )}

          {docState.status === "ready" && docState.url && !isPdf && (
            <button
              type="button"
              onClick={() =>
                setEnlargedDoc({ title, url: docState.url as string })
              }
              title={t.studentsPage.clickToEnlarge}
              className="group relative block aspect-[16/10] w-full overflow-hidden rounded-lg border border-border bg-surface-muted/30"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={docState.url}
                alt={`${student.fullName} — ${title}`}
                className="h-full w-full object-contain transition duration-200 group-hover:scale-[1.02]"
              />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <AnimatePresence>
      <motion.div
        key={`student-details-${student.id}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: shouldReduceMotion ? 0.08 : 0.18 }}
        onClick={onClose}
        className="fixed inset-0 z-[110] flex items-end justify-center bg-black/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="student-details-modal-title"
      >
        <motion.div
          initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
          transition={{ duration: shouldReduceMotion ? 0.08 : 0.22 }}
          onClick={(event) => event.stopPropagation()}
          className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-surface shadow-2xl sm:rounded-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-border bg-surface px-5 py-4">
            <h2
              id="student-details-modal-title"
              className="text-base font-bold text-text-primary sm:text-lg"
            >
              {t.studentsPage.detailsModalTitle}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.common.close}
              className="flex h-8 w-8 items-center justify-center rounded-full text-text-muted transition hover:bg-surface-muted hover:text-text-primary"
            >
              <X size={18} />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 space-y-5 overflow-y-auto p-5">
            {/* A. Student Profile Hero */}
            <div className="flex flex-col items-center gap-4 rounded-2xl border border-primary/15 bg-primary-light/35 p-4 text-center sm:flex-row sm:text-start">
              <StudentPhotoAvatar
                studentId={student.id}
                fullName={student.fullName}
                size="lg"
                className="h-20 w-20 border-2 border-white shadow-sm ring-2 ring-primary/20"
              />

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                  <h3 className="text-lg font-bold text-text-primary">
                    {student.fullName}
                  </h3>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      isGirl
                        ? "bg-pink-100 text-pink-700"
                        : "bg-sky-100 text-sky-700"
                    }`}
                  >
                    {isGirl ? t.common.girl : t.common.boy}
                  </span>
                  {student.isActive !== undefined && (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        student.isActive
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-surface-muted text-text-muted"
                      }`}
                    >
                      {student.isActive
                        ? t.studentsPage.activeStatus
                        : t.studentsPage.inactiveStatus}
                    </span>
                  )}
                </div>

                <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-text-secondary sm:justify-start">
                  <span className="font-medium text-primary">
                    {t.common.rollShort} {student.rollNumber}
                  </span>
                  <span>
                    {t.studentsPage.studentIdLabel}: #{student.id}
                  </span>
                  <span>
                    {t.studentsPage.batchLabel}: {resolvedBatch}
                  </span>
                </div>
              </div>
            </div>

            {/* Profile Details Grid */}
            <div>
              <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-text-muted">
                <User size={14} className="text-primary" />
                {t.studentsPage.detailsSectionProfile}
              </h4>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-border bg-background/60 p-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-medium text-text-muted">
                    <Phone size={12} className="text-primary" />
                    {t.studentsPage.parentWhatsappLabel}
                  </p>
                  <p
                    dir="ltr"
                    className="mt-1 w-fit text-sm font-semibold text-text-primary"
                  >
                    {student.parentWhatsApp || t.common.notAvailable}
                  </p>
                </div>

                <div className="rounded-xl border border-border bg-background/60 p-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-medium text-text-muted">
                    <Users size={12} className="text-primary" />
                    {t.studentsPage.batchLabel}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-text-primary">
                    {resolvedBatch}
                  </p>
                </div>

                <div className="rounded-xl border border-border bg-background/60 p-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-medium text-text-muted">
                    <Calendar size={12} className="text-primary" />
                    {t.studentsPage.admissionDateLabel}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-text-primary">
                    {admissionDateFormatted}
                  </p>
                </div>

                <div className="rounded-xl border border-border bg-background/60 p-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-medium text-text-muted">
                    <Calendar size={12} className="text-primary" />
                    {t.studentsPage.dobLabel}
                  </p>
                  <p className="mt-1 text-sm font-medium text-text-muted">
                    {t.studentsPage.notRecorded}
                  </p>
                </div>

                <div className="rounded-xl border border-border bg-background/60 p-3 sm:col-span-2">
                  <p className="flex items-center gap-1.5 text-[11px] font-medium text-text-muted">
                    <MapPin size={12} className="text-primary" />
                    {t.studentsPage.addressLabel}
                  </p>
                  <p className="mt-1 text-sm font-medium text-text-primary">
                    {student.address || t.common.notAvailable}
                  </p>
                </div>
              </div>
            </div>

            {/* B. Aadhaar Documents */}
            <div>
              <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-text-muted">
                <IdCard size={14} className="text-primary" />
                {t.studentsPage.detailsSectionAadhaar}
              </h4>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {renderDocumentCard(t.studentsPage.frontSide, frontDoc)}
                {renderDocumentCard(t.studentsPage.backSide, backDoc)}
              </div>
            </div>

            {/* C. Additional Information */}
            <div>
              <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-text-muted">
                <ShieldCheck size={14} className="text-primary" />
                {t.studentsPage.detailsSectionAdditional}
              </h4>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-border bg-background/60 p-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-medium text-text-muted">
                    <QrCode size={12} className="text-primary" />
                    {t.studentsPage.colQrCode}
                  </p>
                  <p
                    dir="ltr"
                    className="mt-1 truncate font-mono text-xs font-semibold text-text-primary"
                  >
                    {student.qrToken || t.studentsPage.qrUnavailable}
                  </p>
                </div>

                <div className="rounded-xl border border-border bg-background/60 p-3">
                  <p className="text-[11px] font-medium text-text-muted">
                    {t.studentsPage.accountStatusLabel}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-text-primary">
                    {student.isActive === false
                      ? t.studentsPage.inactiveStatus
                      : t.studentsPage.activeStatus}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex justify-end border-t border-border bg-surface px-5 py-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
            >
              {t.common.close}
            </button>
          </div>
        </motion.div>

        {/* Fullscreen Enlarged Aadhaar Image Viewer */}
        {enlargedDoc && (
          <div
            onClick={(event) => {
              event.stopPropagation();
              setEnlargedDoc(null);
            }}
            className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-black/85 p-4"
            role="dialog"
            aria-modal="true"
            aria-label={enlargedDoc.title}
          >
            <div className="mb-3 flex w-full max-w-4xl items-center justify-between text-white">
              <p className="text-sm font-semibold">
                {student.fullName} — {enlargedDoc.title}
              </p>
              <button
                type="button"
                onClick={() => setEnlargedDoc(null)}
                aria-label={t.common.close}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
              >
                <X size={18} />
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={enlargedDoc.url}
              alt={`${student.fullName} — ${enlargedDoc.title}`}
              onClick={(event) => event.stopPropagation()}
              className="max-h-[82vh] max-w-full rounded-xl object-contain shadow-2xl"
            />
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
