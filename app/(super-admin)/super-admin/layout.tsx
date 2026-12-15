import type { ReactNode } from "react";
import SuperAdminNavbar from "@/components/superAdmin/layout/SuperAdminNavbar";
import SuperAdminBottomNav from "@/components/superAdmin/layout/SuperAdminBottomNav";

export default function SuperAdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background">
      <SuperAdminNavbar />

      <main className="">{children}</main>

      <SuperAdminBottomNav />
    </div>
  );
}
