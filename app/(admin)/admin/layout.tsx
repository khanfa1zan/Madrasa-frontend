"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import AdminHeader from "@/components/admin/layout/AdminHeader";
import AdminBottomNav from "@/components/admin/layout/AdminBottomNav";
import { useAppSelector } from "@/lib/store/hooks";

interface AdminLayoutProps {
  children: React.ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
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

    if (user.role !== "ADMIN") {
      if (user.role === "SUPER_ADMIN") {
        router.replace("/super-admin");
      } else if (user.role === "TEACHER") {
        router.replace("/teacher");
      } else {
        router.replace("/login");
      }
    }
  }, [isInitialized, isAuthenticated, user, router]);

  if (!isInitialized || !isAuthenticated || user?.role !== "ADMIN") {
    return null;
  }

  return (
    <>
      <AdminHeader adminName={user.fullName} />
      <main className="fix min-h-screen pb-20 pt-5">{children}</main>
      <AdminBottomNav />
    </>
  );
}
