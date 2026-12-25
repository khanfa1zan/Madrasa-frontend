"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import TeacherHeader from "@/components/teacher/layout/TeacherHeader";
import TeacherBottomNav from "@/components/teacher/layout/TeacherBottomNav";
import { useAppSelector } from "@/lib/store/hooks";
import DashboardLoadingSkeleton from "@/components/ui/DashboardLoadingSkeleton";

interface TeacherLayoutProps {
  children: React.ReactNode;
}

function TeacherLoadingSkeleton() {
  return (
    <div className="min-h-screen bg-background p-5">
      <div className="fix space-y-8">
        <div className="flex items-center justify-between">
          <div className="skeleton-shimmer h-10 w-36 rounded-lg" />
          <div className="skeleton-shimmer h-10 w-10 rounded-full" />
        </div>

        <div className="space-y-3">
          <div className="skeleton-shimmer h-7 w-52 rounded-md" />
          <div className="skeleton-shimmer h-4 w-64 rounded-md" />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="rounded-xl border border-border bg-surface p-5 space-y-4"
            >
              <div className="skeleton-shimmer h-10 w-10 rounded-lg" />
              <div className="skeleton-shimmer h-5 w-32 rounded-md" />
              <div className="skeleton-shimmer h-8 w-24 rounded-md" />
            </div>
          ))}
        </div>

        <div className="skeleton-shimmer h-48 w-full rounded-xl" />
      </div>
    </div>
  );
}
export default function TeacherLayout({ children }: TeacherLayoutProps) {
  const router = useRouter();

  const { user, isAuthenticated, isInitialized } = useAppSelector(
    (state) => state.auth,
  );

  useEffect(() => {
    if (!isInitialized) return;

    if (!isAuthenticated || !user) {
      router.replace("/login");
      return;
    }

    if (user.role !== "TEACHER") {
      if (user.role === "ADMIN") {
        router.replace("/admin");
      } else if (user.role === "SUPER_ADMIN") {
        router.replace("/super-admin");
      }
    }
  }, [isInitialized, isAuthenticated, user, router]);

  if (!isInitialized || !isAuthenticated || user?.role !== "TEACHER") {
    return <DashboardLoadingSkeleton />;
  }
  // 
  return (
    <>
      <TeacherHeader teacherName={user.fullName} />

      <main className="fix min-h-screen pb-20 pt-5">{children}</main>

      <TeacherBottomNav />
    </>
  );
}
