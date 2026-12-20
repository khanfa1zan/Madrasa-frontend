"use client";

import { motion } from "framer-motion";
import { useLanguage } from "@/providers/LanguageProvider";

export default function LanguageToggle() {
  const { language, setLanguage, isRtl } = useLanguage();

  const toggleLanguage = () => {
    setLanguage(language === "en" ? "ur" : "en");
  };

  return (
    <button
      type="button"
      dir="ltr"
      onClick={toggleLanguage}
      className="relative flex h-9 w-16 items-center rounded-full border border-border bg-surface-muted transition-colors hover:bg-background"
      aria-label="Toggle language"
    >
      <motion.div
        className="absolute h-7 w-7 rounded-full bg-primary shadow-sm"
        initial={false}
        animate={{
          x: isRtl ? 2 : 32,
        }}
        transition={{
          type: "spring",
          stiffness: 500,
          damping: 30,
        }}
      />
      <span
        className={`absolute inset-0 flex items-center justify-start px-2 text-[10px] font-bold transition-opacity ${
          isRtl ? "opacity-0" : "opacity-100"
        }`}
      >
        EN
      </span>
      <span
        className={`absolute inset-0 flex items-center justify-end px-2 text-[10px] font-bold transition-opacity ${
          isRtl ? "opacity-100" : "opacity-0"
        }`}
      >
        اردو
      </span>
    </button>
  );
}
