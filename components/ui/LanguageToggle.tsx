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
      className="relative flex h-9 items-center gap-0.5 rounded-full border border-border bg-surface px-0.5 transition-colors hover:border-primary/50"
      aria-label="Toggle language"
    >
      <motion.div
        className="absolute h-8 w-[58px] rounded-full bg-primary shadow-sm"
        initial={false}
        animate={{
          x: isRtl ? 58 : 0,
        }}
        transition={{
          type: "spring",
          stiffness: 500,
          damping: 30,
        }}
      />
      <span
        className={`relative z-10 flex h-8 w-[58px] items-center justify-center text-xs font-bold transition-colors ${
          !isRtl ? "text-white" : "text-text-muted"
        }`}
      >
        EN
      </span>
      <span
        className={`relative z-10 flex h-8 w-[58px] items-center justify-center text-xs font-bold transition-colors ${
          isRtl ? "text-white" : "text-text-muted"
        }`}
      >
        اردو
      </span>
    </button>
  );
}
