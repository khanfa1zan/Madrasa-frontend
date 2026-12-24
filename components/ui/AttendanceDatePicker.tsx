"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useToast } from "@/providers/ToastProvider";

export const SUNDAY_HOLIDAY_MESSAGE =
  "Sunday is a weekly holiday. Attendance cannot be marked.";

export function getLocalIsoDate(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isSundayIsoDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  return new Date(`${date}T00:00:00`).getDay() === 0;
}

interface AttendanceDatePickerProps {
  value: string;
  onChange: (date: string) => void;
  maxDate?: string;
  minDate?: string;
  locale?: string;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
  align?: "start" | "end";
  highlightedDates?: Set<string>;
}

interface PopupCoords {
  top: number;
  left: number;
  width: number;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const VIEWPORT_PADDING = 12;
const DESKTOP_WIDTH = 284;
const ESTIMATED_POPUP_HEIGHT = 336;

export default function AttendanceDatePicker({
  value,
  onChange,
  maxDate = getLocalIsoDate(),
  minDate,
  locale = "en-IN",
  disabled = false,
  ariaLabel = "Select attendance date",
  className = "",
  align = "start",
  highlightedDates,
}: AttendanceDatePickerProps) {
  const { showToast } = useToast();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popupRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [popupCoords, setPopupCoords] = useState<PopupCoords | null>(null);

  const initialMonth = useMemo(() => {
    const base = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : maxDate;
    const [y, m] = base.split("-").map(Number);
    return { year: y, month: m - 1 };
  }, [value, maxDate]);

  const [viewMonth, setViewMonth] = useState(initialMonth);

  const updatePopupPosition = useCallback(() => {
    if (!triggerRef.current || typeof window === "undefined") return;

    const rect = triggerRef.current.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(DESKTOP_WIDTH, vw - VIEWPORT_PADDING * 2);

    const isRtl =
      document.documentElement.dir === "rtl" ||
      getComputedStyle(triggerRef.current).direction === "rtl";

    const alignRight =
      (align === "end" && !isRtl) || (align === "start" && isRtl);

    let left = alignRight ? rect.right - width : rect.left;
    const maxLeft = Math.max(VIEWPORT_PADDING, vw - width - VIEWPORT_PADDING);
    left = Math.min(Math.max(left, VIEWPORT_PADDING), maxLeft);

    const spaceBelow = vh - rect.bottom - VIEWPORT_PADDING;
    const spaceAbove = rect.top - VIEWPORT_PADDING;
    const popupHeight = popupRef.current?.offsetHeight ?? ESTIMATED_POPUP_HEIGHT;

    let top = rect.bottom + 8;
    if (spaceBelow < popupHeight && spaceAbove > spaceBelow) {
      top = Math.max(VIEWPORT_PADDING, rect.top - popupHeight - 8);
    } else if (top + popupHeight > vh - VIEWPORT_PADDING) {
      top = Math.max(VIEWPORT_PADDING, vh - popupHeight - VIEWPORT_PADDING);
    }

    setPopupCoords({ top, left, width });
  }, [align]);

  useEffect(() => {
    if (!open) return;

    updatePopupPosition();

    function handleOutsideClick(event: MouseEvent | TouchEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    window.addEventListener("resize", updatePopupPosition);
    window.addEventListener("scroll", updatePopupPosition, true);
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("touchstart", handleOutsideClick);

    return () => {
      window.removeEventListener("resize", updatePopupPosition);
      window.removeEventListener("scroll", updatePopupPosition, true);
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
    };
  }, [open, updatePopupPosition]);

  function toggleOpen() {
    if (disabled) return;
    if (!open) {
      setViewMonth(initialMonth);
      updatePopupPosition();
    }
    setOpen((prev) => !prev);
  }

  function stepMonth(delta: number) {
    setViewMonth((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  }

  const calendarDays = useMemo(() => {
    const firstDay = new Date(viewMonth.year, viewMonth.month, 1);
    const startWeekday = firstDay.getDay();
    const totalDays = new Date(viewMonth.year, viewMonth.month + 1, 0).getDate();

    const cells: Array<{ iso: string; day: number; weekday: number } | null> =
      [];

    for (let i = 0; i < startWeekday; i += 1) {
      cells.push(null);
    }

    for (let day = 1; day <= totalDays; day += 1) {
      const dateObj = new Date(viewMonth.year, viewMonth.month, day);
      cells.push({
        iso: getLocalIsoDate(dateObj),
        day,
        weekday: dateObj.getDay(),
      });
    }

    return cells;
  }, [viewMonth]);

  const monthHeading = new Date(
    viewMonth.year,
    viewMonth.month,
    1,
  ).toLocaleDateString(locale, {
    month: "long",
    year: "numeric",
  });

  const displayLabel = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T00:00:00`).toLocaleDateString(locale, {
        day: "numeric",
        month: "short",
        year: "numeric",
        weekday: "short",
      })
    : value;

  function handleDayClick(iso: string, weekday: number) {
    if (weekday === 0) {
      showToast({
        variant: "error",
        title: "Weekly Holiday",
        description: SUNDAY_HOLIDAY_MESSAGE,
      });
      return;
    }

    if (maxDate && iso > maxDate) return;
    if (minDate && iso < minDate) return;

    onChange(iso);
    setOpen(false);
  }

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        onClick={toggleOpen}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-start text-sm text-text-primary transition hover:border-primary/60 focus:border-primary focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span className="truncate font-medium">{displayLabel}</span>
        <CalendarDays size={16} className="shrink-0 text-primary" />
      </button>

      {open && popupCoords && (
        <div
          ref={popupRef}
          role="dialog"
          aria-label={ariaLabel}
          style={{
            top: `${popupCoords.top}px`,
            left: `${popupCoords.left}px`,
            width: `${popupCoords.width}px`,
          }}
          className="fixed z-[120] max-h-[calc(100dvh-24px)] overflow-y-auto rounded-2xl border border-border bg-surface p-3 shadow-xl"
        >
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => stepMonth(-1)}
              aria-label="Previous month"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-text-secondary transition hover:bg-surface-muted rtl:rotate-180"
            >
              <ChevronLeft size={16} />
            </button>

            <span className="text-xs font-bold text-text-primary">
              {monthHeading}
            </span>

            <button
              type="button"
              onClick={() => stepMonth(1)}
              aria-label="Next month"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-text-secondary transition hover:bg-surface-muted rtl:rotate-180"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {WEEKDAYS.map((dayName, idx) => (
              <span
                key={dayName}
                className={`py-1 text-[10px] font-bold uppercase ${
                  idx === 0 ? "text-rose-500" : "text-text-muted"
                }`}
              >
                {dayName}
              </span>
            ))}

            {calendarDays.map((cell, index) => {
              if (!cell) {
                return <span key={`empty-${index}`} className="h-8" />;
              }

              const isSunday = cell.weekday === 0;
              const isOutOfRange =
                (typeof maxDate === "string" &&
                  maxDate !== "" &&
                  cell.iso > maxDate) ||
                (typeof minDate === "string" &&
                  minDate !== "" &&
                  cell.iso < minDate);
              const isSelected = cell.iso === value;
              const hasRecords = highlightedDates?.has(cell.iso) ?? false;

              return (
                <button
                  key={cell.iso}
                  type="button"
                  disabled={isOutOfRange}
                  aria-disabled={isSunday || isOutOfRange}
                  title={isSunday ? SUNDAY_HOLIDAY_MESSAGE : cell.iso}
                  onClick={() => handleDayClick(cell.iso, cell.weekday)}
                  className={`relative flex h-8 w-full items-center justify-center rounded-lg text-xs font-semibold transition ${
                    isSunday
                      ? "cursor-not-allowed bg-surface-muted/80 text-text-muted/55 line-through hover:bg-rose-50"
                      : isSelected
                        ? "bg-primary text-white shadow-xs"
                        : isOutOfRange
                          ? "cursor-not-allowed text-text-muted/35"
                          : "text-text-primary hover:bg-primary-light/60"
                  }`}
                >
                  <span>{cell.day}</span>
                  {hasRecords && !isSunday && !isSelected && (
                    <span className="absolute bottom-1 h-1 w-1 rounded-full bg-primary" />
                  )}
                </button>
              );
            })}
          </div>

          <p className="mt-2 border-t border-border pt-2 text-center text-[10px] text-text-muted">
            Sundays are disabled (weekly holiday).
          </p>
        </div>
      )}
    </div>
  );
}
