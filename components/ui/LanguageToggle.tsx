"use client";

import { useLanguage } from "@/providers/LanguageProvider";

interface LanguageToggleProps {
  variant?: "light" | "dark";
}

/**
 * Segmented Urdu / English toggle button placed in navigation headers.
 * Switches RTL/LTR immediately without reloading the application.
 */
export default function LanguageToggle({
  variant = "light",
}: LanguageToggleProps) {
  const { language, setLanguage } = useLanguage();

  const containerClass =
    variant === "dark"
      ? "inline-flex items-center rounded-full border border-white/25 bg-white/10 p-0.5 backdrop-blur-sm"
      : "inline-flex items-center rounded-full border border-border bg-background p-0.5";

  const activeClass =
    variant === "dark"
      ? "bg-white text-primary shadow-sm"
      : "bg-primary text-white shadow-sm";

  const inactiveClass =
    variant === "dark"
      ? "text-white/85 hover:text-white"
      : "text-text-secondary hover:text-primary";

  return (
    <div
      role="group"
      aria-label="Language switcher"
      dir="ltr"
      className={containerClass}
    >
      <button
        type="button"
        onClick={() => setLanguage("ur")}
        aria-pressed={language === "ur"}
        className={`rounded-full px-2.5 py-1 text-xs font-semibold transition ${
          language === "ur" ? activeClass : inactiveClass
        }`}
      >
        اردو
      </button>
      <button
        type="button"
        onClick={() => setLanguage("en")}
        aria-pressed={language === "en"}
        className={`rounded-full px-2.5 py-1 text-xs font-semibold transition ${
          language === "en" ? activeClass : inactiveClass
        }`}
      >
        EN
      </button>
    </div>
  );
}
