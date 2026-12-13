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
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

export type NavigationMethod = "push" | "replace";

export interface NavigateTransitionOptions {
  method?: NavigationMethod;
}

interface PageTransitionContextValue {
  isTransitioning: boolean;
  navigateWithTransition: (
    href: string,
    options?: NavigateTransitionOptions,
  ) => void;
}

interface ActiveTransition {
  mode: "navigate" | "popstate";
  targetUrl: string;
  targetPathname: string;
  targetSearch: string;
  initialPathname: string;
  method: NavigationMethod;
}

interface SavedScrollStyles {
  htmlOverflow: string;
  bodyOverflow: string;
  bodyPaddingRight: string;
}

const CURTAIN_EASE: [number, number, number, number] = [0.76, 0, 0.24, 1];
const COVER_DURATION_SECONDS = 0.18;
const CURTAIN_DURATION_SECONDS = 0.8;
const REDUCED_MOTION_DURATION_SECONDS = 0.15;
const COVER_FALLBACK_TIMEOUT_MS = 320;
const POPSTATE_SETTLE_TIMEOUT_MS = 220;
const NAVIGATION_FALLBACK_TIMEOUT_MS = 3000;

const CURTAIN_HALVES = [
  {
    key: "split-curtain-top",
    panelClass: "top-0 h-1/2",
    seamClass: "bottom-0",
    exitY: "-100%",
  },
  {
    key: "split-curtain-bottom",
    panelClass: "top-1/2 h-1/2",
    seamClass: "top-0",
    exitY: "100%",
  },
] as const;

const PageTransitionContext =
  createContext<PageTransitionContextValue | null>(null);

function parseInternalUrl(href: string): URL | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const url = new URL(href, window.location.href);
    if (url.origin !== window.location.origin) {
      return null;
    }
    return url;
  } catch {
    return null;
  }
}

/**
 * Centralized horizontal split-curtain navigation transition system.
 * Intercepts internal link clicks, handles browser back/forward navigation,
 * and exposes `navigateWithTransition` for programmatic route changes.
 */
export function PageTransitionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const shouldReduceMotion = useReducedMotion();

  const [activeTransition, setActiveTransition] =
    useState<ActiveTransition | null>(null);
  const [isCurtainVisible, setIsCurtainVisible] = useState(false);
  const [hasCovered, setHasCovered] = useState(false);

  const isTransitioningRef = useRef(false);
  const isCurtainVisibleRef = useRef(false);
  const hasNavigatedRef = useRef(false);
  const lastPathnameRef = useRef<string | null>(pathname);
  const savedScrollStylesRef = useRef<SavedScrollStyles | null>(null);

  useEffect(() => {
    lastPathnameRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    isCurtainVisibleRef.current = isCurtainVisible;
  }, [isCurtainVisible]);

  const lockScroll = useCallback(() => {
    if (typeof document === "undefined" || savedScrollStylesRef.current) {
      return;
    }

    const html = document.documentElement;
    const body = document.body;
    const scrollbarWidth = window.innerWidth - html.clientWidth;

    savedScrollStylesRef.current = {
      htmlOverflow: html.style.overflow,
      bodyOverflow: body.style.overflow,
      bodyPaddingRight: body.style.paddingRight,
    };

    if (scrollbarWidth > 0) {
      body.style.paddingRight = `${scrollbarWidth}px`;
    }

    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
  }, []);

  const unlockScroll = useCallback(() => {
    if (typeof document === "undefined" || !savedScrollStylesRef.current) {
      return;
    }

    const saved = savedScrollStylesRef.current;
    document.documentElement.style.overflow = saved.htmlOverflow;
    document.body.style.overflow = saved.bodyOverflow;
    document.body.style.paddingRight = saved.bodyPaddingRight;
    savedScrollStylesRef.current = null;
  }, []);

  const navigateWithTransition = useCallback(
    (href: string, options?: NavigateTransitionOptions) => {
      if (isTransitioningRef.current) {
        return;
      }

      const url = parseInternalUrl(href);
      if (!url) {
        return;
      }

      const currentUrl =
        window.location.pathname + window.location.search;
      const targetPathAndSearch = url.pathname + url.search;
      const targetUrl = targetPathAndSearch + url.hash;

      // Skip redundant transitions to the exact active route + query.
      if (targetPathAndSearch === currentUrl && !url.hash) {
        return;
      }

      if (
        targetPathAndSearch === currentUrl &&
        url.hash &&
        url.hash === window.location.hash
      ) {
        return;
      }

      isTransitioningRef.current = true;
      hasNavigatedRef.current = false;
      lockScroll();

      setHasCovered(false);
      setActiveTransition({
        mode: "navigate",
        targetUrl,
        targetPathname: url.pathname,
        targetSearch: url.search,
        initialPathname: window.location.pathname,
        method: options?.method ?? "push",
      });
      setIsCurtainVisible(true);
    },
    [lockScroll],
  );

  // Intercept internal `<Link>` and `<a href>` clicks globally in capture phase.
  useEffect(() => {
    function handleDocumentClick(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }

      const anchor = target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) {
        return;
      }

      if (
        (anchor.target && anchor.target !== "_self") ||
        anchor.hasAttribute("download")
      ) {
        return;
      }

      const rawHref = anchor.getAttribute("href");
      if (!rawHref || rawHref.startsWith("#")) {
        return;
      }

      const url = parseInternalUrl(anchor.href);
      if (!url) {
        return;
      }

      const currentPathAndSearch =
        window.location.pathname + window.location.search;
      const targetPathAndSearch = url.pathname + url.search;

      if (targetPathAndSearch === currentPathAndSearch) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      if (isTransitioningRef.current) {
        return;
      }

      navigateWithTransition(targetPathAndSearch + url.hash, {
        method: "push",
      });
    }

    document.addEventListener("click", handleDocumentClick, true);
    return () => {
      document.removeEventListener("click", handleDocumentClick, true);
    };
  }, [navigateWithTransition]);

  // Handle browser Back / Forward navigation.
  useEffect(() => {
    function handlePopState() {
      const targetUrl =
        window.location.pathname + window.location.search + window.location.hash;

      if (isTransitioningRef.current) {
        setActiveTransition((prev) =>
          prev
            ? {
                ...prev,
                mode: "popstate",
                targetUrl,
                targetPathname: window.location.pathname,
                targetSearch: window.location.search,
              }
            : prev,
        );
        return;
      }

      isTransitioningRef.current = true;
      hasNavigatedRef.current = true;
      lockScroll();

      setHasCovered(true);
      setActiveTransition({
        mode: "popstate",
        targetUrl,
        targetPathname: window.location.pathname,
        targetSearch: window.location.search,
        initialPathname: lastPathnameRef.current ?? window.location.pathname,
        method: "replace",
      });
      setIsCurtainVisible(true);
    }

    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, [lockScroll]);

  // Fallback in case the cover animation completion event is skipped.
  useEffect(() => {
    if (!activeTransition || !isCurtainVisible || hasCovered) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setHasCovered(true);
    }, COVER_FALLBACK_TIMEOUT_MS);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [activeTransition, isCurtainVisible, hasCovered]);

  // Execute Next.js router navigation only after the curtains fully cover the screen.
  useEffect(() => {
    if (
      !activeTransition ||
      !isCurtainVisible ||
      !hasCovered ||
      activeTransition.mode !== "navigate" ||
      hasNavigatedRef.current
    ) {
      return;
    }

    hasNavigatedRef.current = true;
    if (activeTransition.method === "replace") {
      router.replace(activeTransition.targetUrl);
    } else {
      router.push(activeTransition.targetUrl);
    }
  }, [activeTransition, isCurtainVisible, hasCovered, router]);

  // Open the curtains once the destination route has committed underneath.
  useEffect(() => {
    if (!activeTransition || !isCurtainVisible || !hasCovered) {
      return;
    }

    let cancelled = false;
    let firstRafId = 0;
    let secondRafId = 0;
    let settleTimerId = 0;

    const triggerReveal = () => {
      firstRafId = window.requestAnimationFrame(() => {
        secondRafId = window.requestAnimationFrame(() => {
          if (!cancelled) {
            setIsCurtainVisible(false);
          }
        });
      });
    };

    const isSamePathname =
      activeTransition.targetPathname === activeTransition.initialPathname;

    if (activeTransition.mode === "popstate") {
      if (pathname !== activeTransition.initialPathname) {
        triggerReveal();
      } else {
        settleTimerId = window.setTimeout(
          triggerReveal,
          POPSTATE_SETTLE_TIMEOUT_MS,
        );
      }
    } else if (hasNavigatedRef.current) {
      if (isSamePathname) {
        if (window.location.search === activeTransition.targetSearch) {
          triggerReveal();
        } else {
          settleTimerId = window.setTimeout(
            triggerReveal,
            POPSTATE_SETTLE_TIMEOUT_MS,
          );
        }
      } else if (
        pathname === activeTransition.targetPathname ||
        (pathname !== null && pathname !== activeTransition.initialPathname)
      ) {
        triggerReveal();
      }
    }

    return () => {
      cancelled = true;
      if (firstRafId) window.cancelAnimationFrame(firstRafId);
      if (secondRafId) window.cancelAnimationFrame(secondRafId);
      if (settleTimerId) window.clearTimeout(settleTimerId);
    };
  }, [activeTransition, isCurtainVisible, hasCovered, pathname]);

  // Safety timeout so stalled navigation never leaves the overlay stuck.
  useEffect(() => {
    if (!activeTransition || !isCurtainVisible) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setIsCurtainVisible(false);
    }, NAVIGATION_FALLBACK_TIMEOUT_MS);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [activeTransition, isCurtainVisible]);

  // Restore scroll locking if provider unmounts mid-transition.
  useEffect(() => {
    return () => {
      unlockScroll();
    };
  }, [unlockScroll]);

  const handleCoverComplete = useCallback(() => {
    if (!isCurtainVisibleRef.current) {
      return;
    }
    setHasCovered((prev) => (prev ? prev : true));
  }, []);

  const handleExitComplete = useCallback(() => {
    isTransitioningRef.current = false;
    hasNavigatedRef.current = false;
    setHasCovered(false);
    setActiveTransition(null);
    unlockScroll();
  }, [unlockScroll]);

  const contextValue = useMemo<PageTransitionContextValue>(
    () => ({
      isTransitioning: activeTransition !== null,
      navigateWithTransition,
    }),
    [activeTransition, navigateWithTransition],
  );

  return (
    <PageTransitionContext.Provider value={contextValue}>
      {children}

      <AnimatePresence onExitComplete={handleExitComplete}>
        {activeTransition &&
          isCurtainVisible &&
          CURTAIN_HALVES.map((half, index) => (
            <motion.div
              key={half.key}
              aria-hidden="true"
              initial={
                activeTransition.mode === "popstate"
                  ? { opacity: 1, y: "0%" }
                  : { opacity: 0, y: "0%" }
              }
              animate={{
                opacity: 1,
                y: "0%",
                transition: {
                  duration:
                    activeTransition.mode === "popstate"
                      ? 0
                      : shouldReduceMotion
                        ? REDUCED_MOTION_DURATION_SECONDS
                        : COVER_DURATION_SECONDS,
                  ease: CURTAIN_EASE,
                },
              }}
              exit={
                shouldReduceMotion
                  ? {
                      opacity: 0,
                      transition: {
                        duration: REDUCED_MOTION_DURATION_SECONDS,
                        ease: "easeOut",
                      },
                    }
                  : {
                      y: half.exitY,
                      transition: {
                        duration: CURTAIN_DURATION_SECONDS,
                        ease: CURTAIN_EASE,
                      },
                    }
              }
              onAnimationComplete={
                index === 0 ? handleCoverComplete : undefined
              }
              style={
                shouldReduceMotion ? undefined : { willChange: "transform" }
              }
              className={`fixed inset-x-0 ${half.panelClass} z-[9999] bg-background select-none`}
            >
              <div
                className={`pointer-events-none absolute inset-x-0 ${half.seamClass} h-px bg-[#0F5A3E]`}
              />
            </motion.div>
          ))}
      </AnimatePresence>
    </PageTransitionContext.Provider>
  );
}

export function usePageTransition(): PageTransitionContextValue {
  const context = useContext(PageTransitionContext);

  if (!context) {
    throw new Error(
      "usePageTransition must be used within PageTransitionProvider",
    );
  }

  return context;
}
