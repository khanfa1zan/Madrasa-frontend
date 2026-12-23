import { useEffect } from "react";

/**
 * Custom hook to manage global scroll lock behavior.
 * Prevents background page scrolling when modals are open.
 * Handles multiple modal states safely with reference counting.
 */
export function useScrollLock(isLocked: boolean) {
  useEffect(() => {
    if (!isLocked) return;

    // Increment lock counter
    const lockCount = parseInt(
      document.documentElement.dataset.scrollLockCount || "0",
      10,
    );
    const newCount = lockCount + 1;
    document.documentElement.dataset.scrollLockCount = newCount.toString();

    // Apply scroll lock only when count is 1 (first modal opening)
    if (newCount === 1) {
      const scrollbarWidth =
        window.innerWidth - document.documentElement.clientWidth;
      document.body.style.overflow = "hidden";
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    // Cleanup: decrement lock counter and restore scroll when count reaches 0
    return () => {
      const currentCount = parseInt(
        document.documentElement.dataset.scrollLockCount || "1",
        10,
      );
      const nextCount = Math.max(0, currentCount - 1);
      document.documentElement.dataset.scrollLockCount = nextCount.toString();

      // Restore scroll only when count reaches 0 (all modals closed)
      if (nextCount === 0) {
        document.body.style.overflow = "";
        document.body.style.paddingRight = "";
      }
    };
  }, [isLocked]);
}
