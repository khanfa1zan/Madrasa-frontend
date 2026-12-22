"use client";

import LanguageToggle from "@/components/ui/LanguageToggle";
import { useLanguage } from "@/providers/LanguageProvider";

interface AdminHeaderProps {
  adminName: string;
}

export default function AdminHeader({ adminName }: AdminHeaderProps) {
  const { t, language } = useLanguage();
  const trimmedName = adminName.trim();

  const displayName = trimmedName || "Admin";

  const portalLabel = language === "ur" ? "ایڈمن پورٹل" : "Admin Portal";
  const roleLabel = language === "ur" ? "ایڈمن" : "Admin";

  return (
    <header className="bg-primary text-white">
      <div className="fix flex items-center justify-between gap-3 py-4">
        <div className="min-w-0">
          <h1 className="truncate text-base font-semibold">
            {t.common.madrasaName}
          </h1>
          <p className="mt-0.5 text-xs text-primary-light">{portalLabel}</p>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <LanguageToggle />
          <div className="text-end">
            <p className="max-w-[140px] truncate text-sm font-medium sm:max-w-xs">
              {displayName}
            </p>
            <p className="text-xs text-primary-light">{roleLabel}</p>
          </div>
        </div>
      </div>
    </header>
  );
}
