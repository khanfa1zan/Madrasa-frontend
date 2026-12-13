"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { apiRequest } from "@/lib/api/api-client";
import LoadingButton from "@/components/ui/LoadingButton";
import {
  DashboardSkeleton,
  LoadingReveal,
  Skeleton,
} from "@/components/ui/Skeleton";
import { useToast } from "@/providers/ToastProvider";
import CreateBatchModal from "./modals/CreateBatchModal";
import EditBatchModal from "./modals/EditBatchModal";
import SuperAdminBottomNav from "../layout/SuperAdminBottomNav";

interface BatchTeacher {
  id: number;
  fullName: string;
}

interface Batch {
  id: number;
  batchName: string;
  startTime: string;
  endTime: string;
  isActive: boolean;
  studentCount: number;
  teachers: BatchTeacher[];
}

const navigation = [
  { label: "Overview", href: "/super-admin", icon: "▦" },
  { label: "Batches", href: "/super-admin/batches", icon: "▤" },
  { label: "Students", href: "/super-admin/students", icon: "♙" },
  { label: "Attendance", href: "/super-admin/attendance", icon: "▣" },
  { label: "Fees", href: "/super-admin/fees", icon: "₹" },
];

const initialForm = {
  batchName: "",
  startTime: "",
  endTime: "",
};

function formatTime(time: string) {
  const [hours, minutes] = time.split(":").map(Number);

  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export default function SuperAdminBatchesScreen() {
  const pathname = usePathname();
  const { showToast } = useToast();

  const [batches, setBatches] = useState<Batch[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [deactivatingId, setDeactivatingId] = useState<number | null>(null);
  const [error, setError] = useState("");

  // Create modal
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Edit modal
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingBatch, setEditingBatch] = useState<Batch | null>(null);

  const fetchBatches = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const result = await apiRequest<Batch[]>("/api/batches");
      setBatches(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load batches.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchBatches();
  }, [fetchBatches]);

  const filteredBatches = useMemo(
    () =>
      batches.filter((batch) =>
        batch.batchName.toLowerCase().includes(search.toLowerCase()),
      ),
    [batches, search],
  );

  // EDIT MODAL

  function openEditModal(batch: Batch) {
    setEditingBatch(batch);
    setShowEditModal(true);
  }

  function closeEditModal() {
    setShowEditModal(false);
    setEditingBatch(null);
  }

  // DEACTIVATE BATCH

  async function deactivateBatch(batch: Batch) {
    if (deactivatingId !== null) return;

    const confirmed = window.confirm(`Deactivate ${batch.batchName}?`);

    if (!confirmed) return;

    try {
      setDeactivatingId(batch.id);
      setError("");

      await apiRequest<void>(`/api/batches/${batch.id}`, {
        method: "DELETE",
      });

      showToast({
        variant: "success",
        title: "Batch deactivated",
        description: `${batch.batchName} is now inactive.`,
      });

      await fetchBatches();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to deactivate batch.";
      setError(message);
      showToast({
        variant: "error",
        title: "Unable to deactivate batch",
        description: message,
      });
    } finally {
      setDeactivatingId(null);
    }
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <main className="fix space-y-5 py-4">
        <section className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-text-primary">
              Batch Management
            </h1>
            <p className="mt-1 text-xs text-text-muted">
              Manage batches, teachers and students.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="shrink-0 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
          >
            + Create Batch
          </button>
        </section>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-border bg-surface p-3 shadow-sm">
            <p className="text-xs text-text-muted">Total Batches</p>
            {loading && batches.length === 0 ? (
              <Skeleton className="mt-1.5 h-7 w-12" />
            ) : (
              <p className="mt-1 text-xl font-bold text-text-primary">
                {batches.length}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-border bg-surface p-3 shadow-sm">
            <p className="text-xs text-text-muted">Active Batches</p>
            {loading && batches.length === 0 ? (
              <Skeleton className="mt-1.5 h-7 w-12" />
            ) : (
              <p className="mt-1 text-xl font-bold text-primary">
                {batches.filter((batch) => batch.isActive).length}
              </p>
            )}
          </div>
        </div>

        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search batches..."
          className="h-11 w-full rounded-xl border border-border bg-surface px-4 text-sm text-text-primary outline-none focus:border-primary"
        />

        {error && (
          <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {loading ? (
          <DashboardSkeleton variant="batches" />
        ) : filteredBatches.length === 0 ? (
          <LoadingReveal>
            <div className="rounded-xl border border-border bg-surface p-8 text-center">
              <p className="text-sm font-medium text-text-primary">
                No batches found
              </p>
              <p className="mt-1 text-xs text-text-muted">
                Try another search or create a new batch.
              </p>
            </div>
          </LoadingReveal>
        ) : (
          <LoadingReveal>
            <section className="space-y-3">
              {filteredBatches.map((batch, index) => (
                <motion.article
                  key={batch.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.04 }}
                  className="rounded-xl border border-border bg-surface p-4 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-bold text-text-primary">
                        {batch.batchName}
                      </h2>
                      <p className="mt-1 text-xs text-text-muted">
                        {formatTime(batch.startTime)} –{" "}
                        {formatTime(batch.endTime)}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
                        batch.isActive
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-surface-muted text-text-muted"
                      }`}
                    >
                      {batch.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>

                  <div className="mt-4 flex items-center gap-5 border-y border-border py-3">
                    <div>
                      <p className="text-[10px] text-text-muted">Students</p>
                      <p className="mt-1 text-sm font-semibold text-text-primary">
                        {batch.studentCount}
                      </p>
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] text-text-muted">
                        Assigned Teachers
                      </p>
                      <p className="mt-1 truncate text-sm font-medium text-text-primary">
                        {batch.teachers.length
                          ? batch.teachers
                              .map((teacher) => teacher.fullName)
                              .join(", ")
                          : "No teachers assigned"}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => void openEditModal(batch)}
                      className="text-xs font-semibold text-primary"
                    >
                      Edit
                    </button>

                    <Link
                      href={`/super-admin/batches/${batch.id}`}
                      className="text-xs font-semibold text-primary"
                    >
                      Manage Batch →
                    </Link>

                    {batch.isActive && (
                      <LoadingButton
                        type="button"
                        isLoading={deactivatingId === batch.id}
                        loadingText="Deactivating..."
                        spinnerSize="xs"
                        disabled={deactivatingId !== null}
                        onClick={() => void deactivateBatch(batch)}
                        className="text-xs font-medium text-red-600 disabled:opacity-50"
                      >
                        Deactivate
                      </LoadingButton>
                    )}
                  </div>
                </motion.article>
              ))}
            </section>
          </LoadingReveal>
        )}
      </main>

      {/* CREATE BATCH MODAL */}
      {showCreateModal && (
        <CreateBatchModal
          onClose={() => setShowCreateModal(false)}
          onCreated={fetchBatches}
        />
      )}

      {/* EDIT BATCH MODAL */}
      {showEditModal && editingBatch && (
        <EditBatchModal
          batch={editingBatch}
          onClose={closeEditModal}
          onUpdated={fetchBatches}
        />
      )}

      {/* <SuperAdminBottomNav /> */}
    </div>
  );
}
