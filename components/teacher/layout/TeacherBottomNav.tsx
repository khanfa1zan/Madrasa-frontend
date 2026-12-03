
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { label: "Batches", href: "/teacher" },
  { label: "Students", href: "/teacher/students" },
  { label: "Attendance", href: "/teacher/attendance" },
  { label: "Fees", href: "/teacher/fees" },
  { label: "Profile", href: "/teacher/profile" },
];

export default function TeacherBottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 z-50 w-full border-t border-border bg-surface">
      <div className="fix flex items-center justify-between py-3">
        {navItems.map((item) => {
          const isActive = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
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
