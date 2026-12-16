"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import TeacherHeader from "@/components/teacher/layout/TeacherHeader";
import TeacherBottomNav from "@/components/teacher/layout/TeacherBottomNav";
import { useAppSelector } from "@/lib/store/hooks";

interface TeacherLayoutProps {
  children: React.ReactNode;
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
    return null;
  }

  return (
    <>
      <TeacherHeader teacherName={user.fullName} />

      <main className="fix min-h-screen pb-20 pt-5">{children}</main>

      <TeacherBottomNav />
    </>
  );
}
