"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  CalendarCheck,
  Layers,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

const navItems = [
  { label: "Batches", href: "/teacher", icon: Layers, requiresBatch: false },
  {
    label: "Students",
    href: "/teacher/students",
    icon: Users,
    requiresBatch: true,
  },
  {
    label: "Attendance",
    href: "/teacher/attendance",
    icon: CalendarCheck,
    requiresBatch: true,
  },
  { label: "Fees", href: "/teacher/fees", icon: Wallet, requiresBatch: true },
  {
    label: "Profile",
    href: "/teacher/profile",
    icon: UserRound,
    requiresBatch: false,
  },
] as const;

export default function TeacherBottomNav() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const shouldReduceMotion = useReducedMotion();

  const batchId = searchParams.get("batchId");
  const hasBatch = Boolean(batchId);
  const [showMessage, setShowMessage] = useState(false);

  useEffect(() => {
    if (!showMessage) return;

    const timer = window.setTimeout(() => setShowMessage(false), 2200);
    return () => window.clearTimeout(timer);
  }, [showMessage]);

  return (
    <>
      <AnimatePresence>
        {showMessage && (
          <motion.div
            initial={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 12, scale: 0.95 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 8, scale: 0.95 }
            }
            transition={{ duration: shouldReduceMotion ? 0.1 : 0.2 }}
            className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-xl bg-[#0A452E] px-4 py-3 text-sm font-medium text-white shadow-xl md:px-5"
            role="status"
            aria-live="polite"
          >
            Please select a batch first.
          </motion.div>
        )}
      </AnimatePresence>

      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(0,0,0,0.05)] backdrop-blur-xl">
        <div className="fix grid grid-cols-5 py-2">
          {navItems.map((item) => {
            const disabled = item.requiresBatch && !hasBatch;
            const isActive = pathname === item.href;
            const href = batchId ? `${item.href}?batchId=${batchId}` : item.href;
            const Icon = item.icon;

            const content = (
              <>
                {isActive && !disabled && (
                  <motion.span
                    layoutId="teacher-nav-indicator"
                    className="absolute -top-2 h-[3px] w-9 rounded-full bg-primary"
                    transition={
                      shouldReduceMotion
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 380, damping: 30 }
                    }
                  />
                )}

                <motion.span
                  whileTap={
                    !disabled && !shouldReduceMotion
                      ? { scale: 0.88 }
                      : undefined
                  }
                  className="flex flex-col items-center gap-1"
                >
                  <Icon size={21} strokeWidth={isActive ? 2.4 : 1.8} />
                  <span>{item.label}</span>
                </motion.span>
              </>
            );

            const className = `relative flex flex-col items-center gap-1 rounded-lg py-1 text-[10px] font-medium transition-colors duration-200 ${
              disabled
                ? "cursor-not-allowed text-gray-400 opacity-50"
                : isActive
                  ? "text-primary"
                  : "text-text-muted hover:text-primary"
            }`;

            if (disabled) {
              return (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => setShowMessage(true)}
                  className={className}
                  aria-disabled="true"
                >
                  {content}
                </button>
              );
            }

            return (
              <Link
                key={item.href}
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={className}
              >
                {content}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
