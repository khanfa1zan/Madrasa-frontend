"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useLanguage } from "@/providers/LanguageProvider";

interface MonthPickerProps {
  value: string; // YYYY-MM
  onChange: (nextMonth: string) => void;
  disabled?: boolean;
}

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

function parseMonthString(monthStr: string): { year: number; month: number } {
  const [yearPart, monthPart] = monthStr.split("-").map(Number);
  const now = new Date();
  return {
    year: Number.isFinite(yearPart) ? yearPart : now.getFullYear(),
    month: Number.isFinite(monthPart) ? monthPart : now.getMonth() + 1,
  };
}

function formatMonthLabel(monthStr: string, locale: string): string {
  const { year, month } = parseMonthString(monthStr);
  return new Date(year, month - 1, 1).toLocaleDateString(locale, {
    month: "long",
    year: "numeric",
  });
}

function shiftMonth(monthStr: string, delta: number): string {
  const { year, month } = parseMonthString(monthStr);
  const next = new Date(year, month - 1 + delta, 1);
  return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * Custom green-and-white animated month picker.
 * Browsing years in the popover updates local preview state only;
 * `onChange` fires exclusively when the user confirms a month.
 */
export default function MonthPicker({
  value,
  onChange,
  disabled = false,
}: MonthPickerProps) {
  const { language, t } = useLanguage();
  const locale = language === "ur" ? "ur-PK" : "en-IN";
  const shouldReduceMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);

  const selected = parseMonthString(value);
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  const [isOpen, setIsOpen] = useState(false);
  const [browsingYear, setBrowsingYear] = useState(selected.year);

  function toggleOpen() {
    if (disabled) return;
    setIsOpen((prev) => {
      const next = !prev;
      if (next) {
        setBrowsingYear(selected.year);
      }
      return next;
    });
  }

  function handleSelectMonth(monthNumber: number) {
    const formatted = `${browsingYear}-${String(monthNumber).padStart(2, "0")}`;
    setIsOpen(false);
    if (formatted !== value) {
      onChange(formatted);
    }
  }

  function handleStepMonth(delta: number) {
    if (disabled) return;
    const nextValue = shiftMonth(value, delta);
    const nextParsed = parseMonthString(nextValue);
    setBrowsingYear(nextParsed.year);
    onChange(nextValue);
  }

  // Close popover on outside pointer click or Escape key.
  useEffect(() => {
    if (!isOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative">
      <div className="flex items-center gap-1.5 rounded-xl border border-border bg-surface p-1.5 shadow-sm transition-colors focus-within:border-primary/50">
        <button
          type="button"
          onClick={() => handleStepMonth(-1)}
          disabled={disabled}
          aria-label={t.overview.previousMonth}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-text-secondary transition hover:bg-surface-muted hover:text-primary active:scale-95 disabled:opacity-50"
        >
          <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
        </button>

        <button
          type="button"
          onClick={toggleOpen}
          disabled={disabled}
          aria-expanded={isOpen}
          aria-haspopup="dialog"
          aria-label={t.overview.chooseMonthYear}
          className="flex h-9 min-w-0 flex-1 items-center justify-between gap-2 rounded-lg px-2.5 text-start transition hover:bg-surface-muted/70 disabled:opacity-50"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0F5A3E]/10 text-[#0F5A3E]">
              <Calendar className="h-3.5 w-3.5" />
            </span>
            <span className="truncate text-sm font-semibold text-text-primary">
              {formatMonthLabel(value, locale)}
            </span>
          </span>

          <ChevronDown
            className={`h-4 w-4 shrink-0 text-text-muted transition-transform duration-200 ${
              isOpen ? "rotate-180 text-primary" : ""
            }`}
          />
        </button>

        <button
          type="button"
          onClick={() => handleStepMonth(1)}
          disabled={disabled}
          aria-label={t.overview.nextMonth}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-text-secondary transition hover:bg-surface-muted hover:text-primary active:scale-95 disabled:opacity-50"
        >
          <ChevronRight className="h-4 w-4 rtl:rotate-180" />
        </button>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            role="dialog"
            aria-label={t.overview.chooseMonthYear}
            initial={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: -6, scale: 0.98 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              shouldReduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: -6, scale: 0.98 }
            }
            transition={{
              duration: shouldReduceMotion ? 0.1 : 0.2,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="absolute inset-x-0 top-full z-30 mt-2 rounded-2xl border border-border bg-surface p-3.5 shadow-xl sm:start-0 sm:end-auto sm:w-80"
          >
            {/* Year Navigation */}
            <div className="mb-3 flex items-center justify-between border-b border-border pb-2.5">
              <button
                type="button"
                onClick={() => setBrowsingYear((y) => y - 1)}
                aria-label={t.overview.previousYear}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background text-text-secondary transition hover:border-primary/40 hover:text-primary active:scale-95"
              >
                <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
              </button>

              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={browsingYear}
                  initial={
                    shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }
                  }
                  animate={{ opacity: 1, y: 0 }}
                  exit={
                    shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }
                  }
                  transition={{ duration: shouldReduceMotion ? 0 : 0.14 }}
                  className="text-sm font-bold tabular-nums text-text-primary"
                >
                  {browsingYear}
                </motion.span>
              </AnimatePresence>

              <button
                type="button"
                onClick={() => setBrowsingYear((y) => y + 1)}
                aria-label={t.overview.nextYear}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background text-text-secondary transition hover:border-primary/40 hover:text-primary active:scale-95"
              >
                <ChevronRight className="h-4 w-4 rtl:rotate-180" />
              </button>
            </div>

            {/* Month Grid */}
            <div className="grid grid-cols-3 gap-1.5">
              {MONTH_NAMES.map((label, index) => {
                const monthNumber = index + 1;
                const isSelected =
                  selected.year === browsingYear &&
                  selected.month === monthNumber;
                const isCurrent =
                  currentYear === browsingYear && currentMonth === monthNumber;

                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => handleSelectMonth(monthNumber)}
                    aria-pressed={isSelected}
                    className={`relative rounded-xl py-2.5 text-xs font-semibold transition active:scale-95 ${
                      isSelected
                        ? "text-white"
                        : isCurrent
                          ? "border border-[#0F5A3E]/30 bg-[#F6FAF8] text-[#0F5A3E] hover:bg-[#0F5A3E]/10"
                          : "text-text-secondary hover:bg-surface-muted hover:text-text-primary"
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="overview-selected-month-pill"
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 32,
                        }}
                        className="absolute inset-0 rounded-xl bg-[#0F5A3E] shadow-sm"
                      />
                    )}
                    <span className="relative z-10">{label}</span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
