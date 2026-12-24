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
    ? trimmedName.endsWith(t.common.hazratSuffix) ||
      trimmedName.endsWith("Hazrat") ||
      trimmedName.endsWith("Teacher")
      ? trimmedName
      : `${trimmedName} ${t.common.hazratSuffix}`
    : t.common.teacherRole;

  return (
    <header className="bg-primary text-white">
      <div className="fix flex items-center justify-between gap-2.5 py-3.5 sm:gap-3 sm:py-4">
        <div className="min-w-0 flex-1 text-start">
          <h1 className="truncate text-sm font-semibold leading-relaxed sm:text-base">
            {t.common.madrasaName}
          </h1>
          <p className="mt-0.5 truncate text-[11px] text-primary-light sm:text-xs">
            {t.common.teacherPortal}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <LanguageToggle />
          <div className="min-w-0 text-end">
            <p className="max-w-[105px] truncate text-xs font-medium leading-relaxed sm:max-w-[180px] sm:text-sm">
              {displayName}
            </p>
            <p className="text-[11px] text-primary-light sm:text-xs">
              {t.common.teacherRole}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
