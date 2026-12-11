"use client";

import { usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";

type Props = {
  batchId?: number | string;
};

const navigation = [
  { label: "Overview", href: "/super-admin", icon: "▦" },
  { label: "Batches", href: "/super-admin/batches", icon: "▤" },
  { label: "Students", href: "/super-admin/students", icon: "♙" },
  { label: "Attendance", href: "/super-admin/attendance", icon: "▣" },
  { label: "Fees", href: "/super-admin/fees", icon: "₹" },
];

export default function SuperAdminBottomNav({ batchId }: Props) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const currentBatchId = batchId ?? searchParams.get("batchId");
  console.log("Bottom Nav batchId:", batchId);
  console.log("Current Batch ID:", currentBatchId);
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(0,0,0,0.05)] backdrop-blur">
      <div className="fix grid grid-cols-5 py-2">
        {navigation.map((item) => {
          const href =
            currentBatchId && ["Students", "Attendance"].includes(item.label)
              ? `${item.href}?batchId=${currentBatchId}`
              : item.href;

          const selected = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={href}
              className={`flex flex-col items-center gap-1 rounded-lg py-1 text-[10px] font-medium transition ${
                selected ? "text-primary" : "text-text-muted hover:text-primary"
              }`}
            >
              <span className="text-xl leading-6">{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
