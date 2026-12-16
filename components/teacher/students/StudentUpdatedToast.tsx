"use client";

import { useLanguage } from "@/providers/LanguageProvider";

interface StudentUpdatedToastProps {
  studentName: string;
}

export default function StudentUpdatedToast({
  studentName,
}: StudentUpdatedToastProps) {
  const { t } = useLanguage();

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 left-1/2 z-[150] w-[calc(100%-32px)] max-w-md -translate-x-1/2 rounded-xl border border-border bg-surface p-4 shadow-xl"
    >
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-700">
          ✓
        </div>

        <div className="min-w-0">
          <p className="text-sm font-semibold">
            {t.studentsPage.updatedToastTitle}
          </p>
          <p className="mt-1 text-xs text-text-muted">{studentName}</p>
        </div>
      </div>
    </div>
  );
}
