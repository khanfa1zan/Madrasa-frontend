"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { subscribeColdStartStatus } from "@/lib/api/api-client";
import { useLanguage } from "@/providers/LanguageProvider";
import Spinner from "./Spinner";

/**
 * Displays a non-blocking status banner when the Render backend is waking up
 * and requests are automatically retrying.
 */
export default function ColdStartBanner() {
  const { t } = useLanguage();
  const shouldReduceMotion = useReducedMotion();
  const [isStarting, setIsStarting] = useState(false);

  useEffect(() => {
    return subscribeColdStartStatus(setIsStarting);
  }, []);

  return (
    <AnimatePresence>
      {isStarting && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={
            shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }
          }
          animate={{ opacity: 1, y: 0 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
          transition={{ duration: shouldReduceMotion ? 0.1 : 0.2 }}
          className="fixed inset-x-0 top-4 z-[160] flex justify-center px-4 pointer-events-none"
        >
          <div className="pointer-events-auto flex items-center gap-3 rounded-xl border border-[#0F5A3E]/25 bg-surface px-4 py-3 text-sm font-medium text-text-primary shadow-xl">
            <Spinner size="sm" className="text-primary" />
            <span>{t.common.coldStartMessage}</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
