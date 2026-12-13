"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";

interface SkeletonProps {
  className?: string;
}

/**
 * Base green-tinted shimmer skeleton block.
 */
export function Skeleton({ className = "" }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`skeleton-shimmer rounded-lg ${className}`}
    />
  );
}

interface LoadingRevealProps {
  children: ReactNode;
  className?: string;
}

/**
 * Subtle Framer Motion fade-in when transitioning from skeleton to loaded content.
 */
export function LoadingReveal({ children, className = "" }: LoadingRevealProps) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: "easeOut" }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface CardSkeletonProps {
  hasAvatar?: boolean;
  hasBadge?: boolean;
  hasFooter?: boolean;
  lines?: number;
  className?: string;
}

export function CardSkeleton({
  hasAvatar = false,
  hasBadge = false,
  hasFooter = false,
  lines = 2,
  className = "",
}: CardSkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-xl border border-border bg-surface p-4 shadow-sm ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {hasAvatar && <Skeleton className="h-10 w-10 shrink-0 rounded-full" />}
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-3/5" />
            {lines > 1 && <Skeleton className="h-3 w-2/5" />}
            {lines > 2 && <Skeleton className="h-3 w-4/5" />}
          </div>
        </div>
        {hasBadge && <Skeleton className="h-6 w-16 shrink-0 rounded-full" />}
      </div>

      {hasFooter && (
        <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-3 w-24" />
        </div>
      )}
    </div>
  );
}

interface ListSkeletonProps {
  count?: number;
  variant?: "card" | "compact" | "checkbox";
  label?: string;
  className?: string;
}

export function ListSkeleton({
  count = 4,
  variant = "card",
  label = "Loading items...",
  className = "",
}: ListSkeletonProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className={`space-y-3 ${className}`}
    >
      <span className="sr-only">{label}</span>
      {Array.from({ length: count }).map((_, index) =>
        variant === "checkbox" ? (
          <div
            key={index}
            aria-hidden="true"
            className="flex items-center gap-3 rounded-lg border border-border bg-surface p-3"
          >
            <Skeleton className="h-4 w-4 shrink-0 rounded" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-3.5 w-1/2" />
              <Skeleton className="h-2.5 w-1/3" />
            </div>
          </div>
        ) : variant === "compact" ? (
          <div
            key={index}
            aria-hidden="true"
            className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3.5"
          >
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-2/5" />
              <Skeleton className="h-3 w-1/4" />
            </div>
            <Skeleton className="h-7 w-20 shrink-0 rounded-lg" />
          </div>
        ) : (
          <CardSkeleton key={index} hasAvatar hasBadge hasFooter />
        ),
      )}
    </div>
  );
}

interface TableSkeletonProps {
  rows?: number;
  columns?: number;
  hasSearch?: boolean;
  label?: string;
}

export function TableSkeleton({
  rows = 5,
  columns = 4,
  hasSearch = true,
  label = "Loading table...",
}: TableSkeletonProps) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className="space-y-4"
    >
      <span className="sr-only">{label}</span>
      {hasSearch && (
        <div className="flex gap-2">
          <Skeleton className="h-11 flex-1 rounded-xl" />
          <Skeleton className="h-11 w-28 rounded-xl" />
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
        <div
          className="grid gap-3 bg-surface-muted px-4 py-3.5"
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: columns }).map((_, colIndex) => (
            <Skeleton key={colIndex} className="h-3 w-3/4" />
          ))}
        </div>

        <div className="divide-y divide-border">
          {Array.from({ length: rows }).map((_, rowIndex) => (
            <div
              key={rowIndex}
              className="grid items-center gap-3 px-4 py-4"
              style={{
                gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
              }}
            >
              {Array.from({ length: columns }).map((_, colIndex) => (
                <div key={colIndex} className="flex items-center gap-2">
                  {colIndex === 0 && (
                    <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
                  )}
                  <Skeleton
                    className={`h-3.5 ${colIndex === 0 ? "w-4/5" : "w-3/5"}`}
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading batch attendance..."
      className="space-y-4"
    >
      <span className="sr-only">Loading batch attendance...</span>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <CardSkeleton lines={2} />
        <CardSkeleton lines={2} />
      </div>
      <div className="rounded-xl border border-border bg-surface p-4">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-3 w-20" />
          </div>
          <div className="flex gap-3">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-4 w-16" />
          </div>
        </div>
        <TableSkeleton rows={2} columns={5} hasSearch={false} />
      </div>
    </div>
  );
}

interface DashboardSkeletonProps {
  variant?: "overview" | "batches" | "fees" | "teacherHome" | "students";
}

export function DashboardSkeleton({
  variant = "overview",
}: DashboardSkeletonProps) {
  if (variant === "teacherHome") {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label="Loading assigned batches..."
        className="space-y-3"
      >
        <span className="sr-only">Loading assigned batches...</span>
        <div className="rounded-lg border border-border bg-surface-muted px-3 py-3">
          <Skeleton className="h-6 w-56" />
          <Skeleton className="mt-2 h-4 w-32" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((item) => (
            <CardSkeleton key={item} hasFooter lines={2} />
          ))}
        </div>
      </div>
    );
  }

  if (variant === "batches") {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label="Loading batches..."
        className="space-y-3"
      >
        <span className="sr-only">Loading batches...</span>
        {[1, 2, 3].map((item) => (
          <CardSkeleton key={item} hasBadge hasFooter lines={3} />
        ))}
      </div>
    );
  }

  if (variant === "fees") {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label="Loading fee records..."
        className="space-y-4"
      >
        <span className="sr-only">Loading fee records...</span>
        <div className="grid grid-cols-2 gap-3">
          <Skeleton className="h-20 rounded-xl" />
          <Skeleton className="h-20 rounded-xl" />
        </div>
        <Skeleton className="h-11 rounded-xl" />
        <div className="grid grid-cols-3 gap-2">
          <Skeleton className="h-11 rounded-xl" />
          <Skeleton className="h-11 rounded-xl" />
          <Skeleton className="h-11 rounded-xl" />
        </div>
        <ListSkeleton count={4} variant="compact" />
      </div>
    );
  }

  if (variant === "students") {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label="Loading students..."
        className="space-y-4"
      >
        <span className="sr-only">Loading students...</span>
        <div className="rounded-xl bg-surface p-4 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Skeleton className="h-12 w-12 rounded-xl" />
              <div className="space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-20" />
              </div>
            </div>
            <Skeleton className="h-8 w-24 rounded-lg" />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Skeleton className="h-16 rounded-lg" />
            <Skeleton className="h-16 rounded-lg" />
          </div>
        </div>
        <TableSkeleton rows={5} columns={4} />
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading financial overview..."
      className="space-y-5"
    >
      <span className="sr-only">Loading financial overview...</span>
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-[74px] rounded-xl" />
        <Skeleton className="h-[74px] rounded-xl" />
      </div>

      <div className="space-y-3">
        <Skeleton className="h-6 w-44" />
        <Skeleton className="h-10 rounded-xl" />
        <div className="grid grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((item) => (
            <Skeleton key={item} className="h-24 rounded-xl" />
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <Skeleton className="h-5 w-40" />
        <ListSkeleton count={3} variant="card" />
      </div>
    </div>
  );
}
