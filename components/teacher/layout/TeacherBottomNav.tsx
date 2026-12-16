"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useLanguage } from "@/providers/LanguageProvider";

const navItems = [
  { key: "batches" as const, href: "/teacher" },
  { key: "students" as const, href: "/teacher/students" },
  { key: "attendance" as const, href: "/teacher/attendance" },
  { key: "fees" as const, href: "/teacher/fees" },
  { key: "profile" as const, href: "/teacher/profile" },
];

export default function TeacherBottomNav() {
  const { t } = useLanguage();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const batchId = searchParams.get("batchId");

  return (
    <nav className="fixed bottom-0 inset-x-0 z-50 w-full border-t border-border bg-surface">
      <div className="fix flex items-center justify-between py-3">
        {navItems.map((item) => {
          const isActive = pathname === item.href;

          const href = batchId ? `${item.href}?batchId=${batchId}` : item.href;

          return (
            <Link
              key={item.href}
              href={href}
              className={`text-xs font-medium ${
                isActive ? "text-primary" : "text-text-muted"
              }`}
            >
              {t.nav[item.key]}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
