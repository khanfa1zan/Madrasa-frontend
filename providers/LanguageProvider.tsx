"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import {
  translations,
  DEFAULT_LANGUAGE,
  LANGUAGE_STORAGE_KEY,
  type Language,
  type Translations,
} from "@/lib/i18n/translations";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: Translations;
  isRtl: boolean;
  direction: "ltr" | "rtl";
}

const LanguageContext = createContext<LanguageContextType | undefined>(
  undefined,
);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(DEFAULT_LANGUAGE);
  const [mounted, setMounted] = useState(false);

  // Initialize language from localStorage
  useEffect(() => {
    const stored = localStorage.getItem(
      LANGUAGE_STORAGE_KEY,
    ) as Language | null;
    if (stored && (stored === "en" || stored === "ur")) {
      setLanguageState(stored);
    }
    setMounted(true);
  }, []);

  // Update localStorage and HTML attributes when language changes
  useEffect(() => {
    if (!mounted) return;

    localStorage.setItem(LANGUAGE_STORAGE_KEY, language);

    const html = document.documentElement;
    html.lang = language;
    html.dir = language === "ur" ? "rtl" : "ltr";
  }, [language, mounted]);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
  };

  const isRtl = language === "ur";
  const direction = isRtl ? "rtl" : "ltr";

  const value: LanguageContextType = {
    language,
    setLanguage,
    t: translations[language],
    isRtl,
    direction,
  };

  // Avoid hydration mismatch by not rendering until mounted
  if (!mounted) {
    return <div style={{ visibility: "hidden" }}>{children}</div>;
  }

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return context;
}
