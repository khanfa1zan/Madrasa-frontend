"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

export type ToastVariant = "success" | "error" | "info";
export type ToastPosition = "default" | "bottom-center";

export interface ToastInput {
  variant: ToastVariant;
  title: string;
  description?: string;
  durationMs?: number;
  position?: ToastPosition;
}

interface ToastItem extends ToastInput {
  id: number;
  position: ToastPosition;
}

interface ToastContextValue {
  showToast: (toast: ToastInput) => void;
  dismissToast: (id: number) => void;
}

const DEFAULT_DURATION_MS = 3500;

const VARIANT_STYLES: Record<
  ToastVariant,
  { badge: string; icon: string; border: string }
> = {
  success: {
    badge: "bg-primary-light text-primary-dark",
    icon: "✓",
    border: "border-primary/25",
  },
  error: {
    badge: "bg-red-100 text-red-700",
    icon: "!",
    border: "border-red-200",
  },
  info: {
    badge: "bg-emerald-50 text-primary",
    icon: "i",
    border: "border-border",
  },
};

const ToastContext = createContext<ToastContextValue | null>(null);

/**
 * Centralized toast notification provider for success, error, and status messages.
 */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const shouldReduceMotion = useReducedMotion();
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextIdRef = useRef(1);
  const timersRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(
    new Map(),
  );

  const dismissToast = useCallback((id: number) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    ({
      durationMs = DEFAULT_DURATION_MS,
      position = "default",
      ...input
    }: ToastInput) => {
      const id = nextIdRef.current++;
      setToasts((current) => [...current.slice(-2), { ...input, position, id }]);

      const timer = setTimeout(() => {
        timersRef.current.delete(id);
        setToasts((current) => current.filter((item) => item.id !== id));
      }, durationMs);

      timersRef.current.set(id, timer);
    },
    [],
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const value = useMemo(
    () => ({ showToast, dismissToast }),
    [showToast, dismissToast],
  );

  const defaultToasts = toasts.filter((toast) => toast.position !== "bottom-center");
  const bottomCenterToasts = toasts.filter(
    (toast) => toast.position === "bottom-center",
  );

  const renderToastCard = (toast: ToastItem) => {
    const style = VARIANT_STYLES[toast.variant];

    return (
      <motion.div
        key={toast.id}
        role={toast.variant === "error" ? "alert" : "status"}
        initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
        transition={{
          duration: shouldReduceMotion ? 0.1 : 0.2,
          ease: "easeOut",
        }}
        className={`pointer-events-auto w-full max-w-sm rounded-xl border ${style.border} bg-surface p-3.5 shadow-xl`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${style.badge}`}
          >
            {style.icon}
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-text-primary">
              {toast.title}
            </p>
            {toast.description && (
              <p className="mt-0.5 text-xs text-text-muted">
                {toast.description}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            aria-label="Dismiss notification"
            className="rounded-md px-1 text-base leading-none text-text-muted hover:text-text-primary"
          >
            ×
          </button>
        </div>
      </motion.div>
    );
  };

  return (
    <ToastContext.Provider value={value}>
      {children}

      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed inset-x-0 bottom-20 z-[150] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:bottom-6 sm:end-6 sm:items-end"
      >
        <AnimatePresence initial={false}>
          {defaultToasts.map(renderToastCard)}
        </AnimatePresence>
      </div>

      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed inset-x-0 bottom-20 z-[160] flex flex-col items-center gap-2 px-4 sm:bottom-6"
      >
        <AnimatePresence initial={false}>
          {bottomCenterToasts.map(renderToastCard)}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error("useToast must be used within ToastProvider");
  }

  return context;
}
