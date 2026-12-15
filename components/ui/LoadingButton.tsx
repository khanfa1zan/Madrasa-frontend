"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import Spinner from "./Spinner";

export interface LoadingButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  isLoading?: boolean;
  loadingText?: string;
  spinnerSize?: "xs" | "sm" | "md";
  children: ReactNode;
}

/**
 * Reusable action button with built-in spinner, loading label,
 * `aria-busy`, and duplicate-click protection while async work runs.
 */
export default function LoadingButton({
  isLoading = false,
  loadingText,
  spinnerSize = "sm",
  disabled,
  className = "",
  children,
  type = "button",
  ...props
}: LoadingButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading}
      className={`inline-flex items-center justify-center gap-2 ${className}`}
      {...props}
    >
      {isLoading ? (
        <>
          <Spinner size={spinnerSize} />
          <span>{loadingText ?? children}</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}
