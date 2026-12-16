"use client";

import { useLanguage } from "@/providers/LanguageProvider";

interface StudentRemovedToastProps {
  studentName: string;
  onDismiss: () => void;
}

export default function StudentRemovedToast({
  studentName,
  onDismiss,
}: StudentRemovedToastProps) {
  const { t } = useLanguage();

  return (
    <div className="fixed bottom-20 left-1/2 z-[150] w-[calc(100%-32px)] max-w-md -translate-x-1/2 rounded-xl border border-border bg-surface p-4 shadow-xl">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-700">
          ✓
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">
            {t.studentsPage.removedToastTitle}
          </p>
          <p className="mt-1 text-xs text-text-muted">
            {studentName} {t.studentsPage.removedToastDescSuffix}
          </p>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label={t.common.close}
          className="text-lg text-text-muted"
        >
          ×
        </button>
      </div>
    </div>
  );
}
