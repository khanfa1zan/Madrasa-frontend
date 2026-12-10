"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { apiRequest } from "@/lib/api/api-client";
import CreateBatchModal from "./modals/CreateBatchModal";
import EditBatchModal from "./modals/EditBatchModal";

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

  const [batches, setBatches] = useState<Batch[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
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
    const confirmed = window.confirm(`Deactivate ${batch.batchName}?`);

    if (!confirmed) return;

    try {
      await apiRequest<void>(`/api/batches/${batch.id}`, {
        method: "DELETE",
      });

      await fetchBatches();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to deactivate batch.",
      );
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
            <p className="mt-1 text-xl font-bold text-text-primary">
              {batches.length}
            </p>
          </div>

          <div className="rounded-xl border border-border bg-surface p-3 shadow-sm">
            <p className="text-xs text-text-muted">Active Batches</p>
            <p className="mt-1 text-xl font-bold text-primary">
              {batches.filter((batch) => batch.isActive).length}
            </p>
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
          <div className="space-y-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-36 animate-pulse rounded-xl bg-surface-muted"
              />
            ))}
          </div>
        ) : filteredBatches.length === 0 ? (
          <div className="rounded-xl border border-border bg-surface p-8 text-center">
            <p className="text-sm font-medium text-text-primary">
              No batches found
            </p>
            <p className="mt-1 text-xs text-text-muted">
              Try another search or create a new batch.
            </p>
          </div>
        ) : (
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
                    <button
                      type="button"
                      onClick={() => void deactivateBatch(batch)}
                      className="text-xs font-medium text-red-600"
                    >
                      Deactivate
                    </button>
                  )}
                </div>
              </motion.article>
            ))}
          </section>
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

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(0,0,0,0.05)] backdrop-blur">
        <div className="fix grid grid-cols-5 py-2">
          {navigation.map((item) => {
            const selected = pathname === item.href;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-1 rounded-lg py-1 text-[10px] font-medium transition ${
                  selected
                    ? "text-primary"
                    : "text-text-muted hover:text-primary"
                }`}
              >
                <span className="text-xl leading-6">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
