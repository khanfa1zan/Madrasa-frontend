"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

const navItems = [
  { label: "Batches", href: "/teacher" },
  { label: "Students", href: "/teacher/students" },
  { label: "Attendance", href: "/teacher/attendance" },
  { label: "Fees", href: "/teacher/fees" },
  { label: "Profile", href: "/teacher/profile" },
];

export default function TeacherBottomNav() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const batchId = searchParams.get("batchId");

  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 w-full border-t border-border bg-surface">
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
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
