"use client";

import { useParams } from "next/navigation";
import SuperAdminBatchFeesScreen from "@/components/superAdmin/fees/SuperAdminBatchFeesScreen";

export default function BatchFeesPage() {
  const params = useParams<{ batchId: string }>();

  return <SuperAdminBatchFeesScreen batchId={params.batchId} />;
}
