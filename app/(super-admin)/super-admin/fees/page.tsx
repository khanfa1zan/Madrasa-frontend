"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import SuperAdminBatchFeesScreen from "@/components/superAdmin/fees/SuperAdminBatchFeesScreen";

function SuperAdminFeesContent() {
  const searchParams = useSearchParams();
  const batchId = searchParams.get("batchId") ?? "";

  return <SuperAdminBatchFeesScreen batchId={batchId} />;
}

export default function SuperAdminFeesPage() {
  return (
    <Suspense fallback={null}>
      <SuperAdminFeesContent />
    </Suspense>
  );
}
