// "use client";

// import { useEffect, useState } from "react";
// import { usePathname, useSearchParams } from "next/navigation";
// import Link from "next/link";
// import {
//   LayoutDashboard,
//   Layers,
//   Users,
//   CalendarCheck,
//   Wallet,
// } from "lucide-react";
// import { AnimatePresence, motion } from "framer-motion";

// type Props = {
//   batchId?: number | string;
//   activeItem?: "Overview" | "Batches" | "Students" | "Attendance" | "Fees";
// };

// const navigation = [
//   {
//     label: "Overview",
//     href: "/super-admin",
//     icon: LayoutDashboard,
//     requiresBatch: false,
//   },
//   {
//     label: "Batches",
//     href: "/super-admin/batches",
//     icon: Layers,
//     requiresBatch: false,
//   },
//   {
//     label: "Students",
//     href: "/super-admin/students",
//     icon: Users,
//     requiresBatch: true,
//   },
//   {
//     label: "Attendance",
//     href: "/super-admin/attendance",
//     icon: CalendarCheck,
//     requiresBatch: true,
//   },
//   {
//     label: "Fees",
//     href: "/super-admin/fees",
//     icon: Wallet,
//     requiresBatch: true,
//   },
// ];

// export default function SuperAdminBottomNav({ batchId, activeItem }: Props) {
//   const pathname = usePathname();
//   const searchParams = useSearchParams();

//   const currentBatchId = batchId ?? searchParams.get("batchId");
//   const hasBatch = Boolean(currentBatchId);
//   const [showMessage, setShowMessage] = useState(false);

//   useEffect(() => {
//     if (!showMessage) return;

//     const timer = window.setTimeout(() => setShowMessage(false), 2200);
//     return () => window.clearTimeout(timer);
//   }, [showMessage]);

//   return (
//     <>
//       <AnimatePresence>
//         {showMessage && (
//           <motion.div
//             initial={{ opacity: 0, y: 12, scale: 0.95 }}
//             animate={{ opacity: 1, y: 0, scale: 1 }}
//             exit={{ opacity: 0, y: 8, scale: 0.95 }}
//             transition={{ duration: 0.2 }}
//             className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-[#0A452E] px-2   md:px-5 py-3 text-sm font-medium text-white shadow-xl"
//             role="status"
//           >
//             Please select a batch first.
//           </motion.div>
//         )}
//       </AnimatePresence>

//       <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(0,0,0,0.05)] backdrop-blur-xl">
//         <div className="fix grid grid-cols-5 py-2">
//           {navigation.map((item) => {
//             const disabled = item.requiresBatch && !hasBatch;

//             const href =
//               item.requiresBatch && hasBatch
//                 ? `${item.href}?batchId=${currentBatchId}`
//                 : item.href;

//             const selected = activeItem
//               ? activeItem === item.label
//               : item.href === "/super-admin"
//                 ? pathname === item.href
//                 : pathname === item.href ||
//                   pathname.startsWith(`${item.href}/`);

//             const Icon = item.icon;

//             const content = (
//               <>
//                 {selected && !disabled && (
//                   <motion.span
//                     layoutId="super-admin-nav-indicator"
//                     className="absolute -top-2 h-[3px] w-9 rounded-full bg-primary"
//                     transition={{ type: "spring", stiffness: 380, damping: 30 }}
//                   />
//                 )}

//                 <motion.span
//                   whileTap={!disabled ? { scale: 0.88 } : undefined}
//                   className="flex flex-col items-center gap-1"
//                 >
//                   <Icon size={21} strokeWidth={selected ? 2.4 : 1.8} />
//                   <span>{item.label}</span>
//                 </motion.span>
//               </>
//             );

//             const className = `relative flex flex-col items-center gap-1 rounded-lg py-1 text-[10px] font-medium transition-colors duration-200 ${
//               disabled
//                 ? "cursor-not-allowed text-gray-400 opacity-50"
//                 : selected
//                   ? "text-primary"
//                   : "text-text-muted hover:text-primary"
//             }`;

//             if (disabled) {
//               return (
//                 <button
//                   key={item.href}
//                   type="button"
//                   onClick={() => setShowMessage(true)}
//                   className={className}
//                   aria-disabled="true"
//                 >
//                   {content}
//                 </button>
//               );
//             }

//             return (
//               <Link
//                 key={item.href}
//                 href={href}
//                 aria-current={selected ? "page" : undefined}
//                 className={className}
//               >
//                 {content}
//               </Link>
//             );
//           })}
//         </div>
//       </nav>
//     </>
//   );
// }
//
//

"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard,
  Layers,
  Users,
  CalendarCheck,
  Wallet,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useLanguage } from "@/providers/LanguageProvider";

export default function SuperAdminBottomNav() {
  const { t } = useLanguage();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const navigation = [
    {
      key: "Overview",
      label: t.nav.overview,
      href: "/super-admin",
      icon: LayoutDashboard,
      requiresBatch: false,
    },
    {
      key: "Batches",
      label: t.nav.batches,
      href: "/super-admin/batches",
      icon: Layers,
      requiresBatch: false,
    },
    {
      key: "Students",
      label: t.nav.students,
      href: "/super-admin/students",
      icon: Users,
      requiresBatch: true,
    },
    {
      key: "Attendance",
      label: t.nav.attendance,
      href: "/super-admin/attendance",
      icon: CalendarCheck,
      requiresBatch: true,
    },
    {
      key: "Fees",
      label: t.nav.fees,
      href: "/super-admin/fees",
      icon: Wallet,
      requiresBatch: true,
    },
  ];

  const batchMatch = pathname.match(/^\/super-admin\/batches\/([^/?#]+)/);
  const pathBatchId = batchMatch?.[1] ?? null;
  const currentBatchId = searchParams.get("batchId") ?? pathBatchId;
  const hasBatch = Boolean(currentBatchId);
  const [showMessage, setShowMessage] = useState(false);

  useEffect(() => {
    if (!showMessage) return;

    const timer = window.setTimeout(() => setShowMessage(false), 2200);
    return () => window.clearTimeout(timer);
  }, [showMessage]);

  return (
    <>
      <AnimatePresence>
        {showMessage && (
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-24 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-[#0A452E] px-4 py-3 text-sm font-medium text-white shadow-xl md:px-5"
            role="status"
          >
            {t.common.pleaseSelectBatchFirst}
          </motion.div>
        )}
      </AnimatePresence>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(0,0,0,0.05)] backdrop-blur-xl">
        <div className="fix grid grid-cols-5 py-2">
          {navigation.map((item) => {
            const disabled = item.requiresBatch && !hasBatch;

            const href =
              item.requiresBatch && hasBatch
                ? `${item.href}?batchId=${currentBatchId}`
                : item.href;

            const isBatchWorkspace = pathname.startsWith(
              "/super-admin/batches/",
            );

            const selected =
              item.key === "Fees" && isBatchWorkspace
                ? true
                : item.href === "/super-admin"
                  ? pathname === item.href
                  : item.href === "/super-admin/batches"
                    ? pathname === item.href
                    : pathname === item.href ||
                      pathname.startsWith(`${item.href}/`);

            const Icon = item.icon;

            const content = (
              <>
                {selected && !disabled && (
                  <motion.span
                    layoutId="super-admin-nav-indicator"
                    className="absolute -top-2 h-[3px] w-9 rounded-full bg-primary"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}

                <motion.span
                  whileTap={!disabled ? { scale: 0.88 } : undefined}
                  className="flex flex-col items-center gap-1"
                >
                  <Icon size={21} strokeWidth={selected ? 2.4 : 1.8} />
                  <span>{item.label}</span>
                </motion.span>
              </>
            );

            const className = `relative flex flex-col items-center gap-1 rounded-lg py-1 text-[10px] font-medium transition-colors duration-200 ${
              disabled
                ? "cursor-not-allowed text-gray-400 opacity-50"
                : selected
                  ? "text-primary"
                  : "text-text-muted hover:text-primary"
            }`;

            if (disabled) {
              return (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => setShowMessage(true)}
                  className={className}
                  aria-disabled="true"
                >
                  {content}
                </button>
              );
            }

            return (
              <Link
                key={item.href}
                href={href}
                aria-current={selected ? "page" : undefined}
                className={className}
              >
                {content}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
