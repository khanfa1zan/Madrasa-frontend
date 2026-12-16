"use client";

import LanguageToggle from "@/components/ui/LanguageToggle";
import { useLanguage } from "@/providers/LanguageProvider";

interface TeacherHeaderProps {
  teacherName: string;
}

export default function TeacherHeader({ teacherName }: TeacherHeaderProps) {
  const { t } = useLanguage();
  const trimmedName = teacherName.trim();

  const displayName = trimmedName
    ? trimmedName.endsWith("Hazrat") ||
      trimmedName.endsWith("حضرت") ||
      trimmedName.endsWith("Teacher") ||
      trimmedName.endsWith("استاد")
      ? trimmedName
      : `${trimmedName} ${t.common.hazratSuffix}`
    : t.common.teacherRole;

  return (
    <header className="bg-primary text-white">
      <div className="fix flex items-center justify-between gap-3 py-4">
        <div className="min-w-0">
          <h1 className="truncate text-base font-semibold">
            {t.common.madrasaName}
          </h1>
          <p className="mt-0.5 text-xs text-primary-light">
            {t.common.teacherPortal}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <LanguageToggle variant="dark" />

          <div className="text-end">
            <p className="max-w-[140px] truncate text-sm font-medium sm:max-w-xs">
              {displayName}
            </p>
            <p className="text-xs text-primary-light">{t.common.teacherRole}</p>
          </div>
        </div>
      </div>
    </header>
  );
}
