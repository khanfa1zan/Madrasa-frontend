"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  Clock,
  GraduationCap,
  Layers,
  Pencil,
  Trash2,
  UserX,
  Users,
} from "lucide-react";
import { apiRequest } from "@/lib/api/api-client";
import {
  DashboardSkeleton,
  LoadingReveal,
  Skeleton,
} from "@/components/ui/Skeleton";
import { useLanguage } from "@/providers/LanguageProvider";
import { useToast } from "@/providers/ToastProvider";
import CreateBatchModal from "./modals/CreateBatchModal";
import EditBatchModal from "./modals/EditBatchModal";
import DeleteBatchModal from "./modals/DeleteBatchModal";

interface BatchTeacher {
  id: number;
  fullName: string;
  profileImage?: string | null;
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

function getTeacherInitials(fullName: string): string {
  return fullName
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function formatTime(time: string, language: string) {
  const [hours, minutes] = time.split(":").map(Number);

  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString(
    language === "ur" ? "ur-PK" : "en-IN",
    {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    },
  );
}

export default function SuperAdminBatchesScreen() {
  const { language, t } = useLanguage();
  const { showToast } = useToast();

  const [batches, setBatches] = useState<Batch[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Create modal
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Edit modal
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingBatch, setEditingBatch] = useState<Batch | null>(null);

  // Delete confirmation modal
  const [batchToDelete, setBatchToDelete] = useState<Batch | null>(null);

  const fetchBatches = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const result = await apiRequest<Batch[]>("/api/batches");
      setBatches(result.filter((batch) => batch.isActive));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t.batchesPage.failedToLoadBatches,
      );
    } finally {
      setLoading(false);
    }
  }, [t.batchesPage.failedToLoadBatches]);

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

  // DELETE BATCH (soft-delete via backend)

  async function deleteBatch(batchId: number) {
    const targetBatch = batches.find((item) => item.id === batchId);

    try {
      setError("");

      await apiRequest<void>(`/api/batches/${batchId}`, {
        method: "DELETE",
      });

      setBatches((current) => current.filter((item) => item.id !== batchId));

      showToast({
        variant: "success",
        title: t.batchesPage.batchDeletedToast,
        description: targetBatch
          ? `${targetBatch.batchName} ${t.batchesPage.batchDeletedDesc}`
          : t.batchesPage.batchDeletedToast,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : t.batchesPage.failedDeleteBatch;
      setError(message);
      showToast({
        variant: "error",
        title: t.batchesPage.failedDeleteBatch,
        description: message,
      });
      throw new Error(message);
    }
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <main className="fix space-y-5 py-4">
        <section className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-text-primary">
              {t.batchesPage.title}
            </h1>
            <p className="mt-1 text-xs text-text-muted">
              {t.batchesPage.subtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="shrink-0 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
          >
            {t.batchesPage.createBatch}
          </button>
        </section>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-border bg-surface p-3 shadow-sm">
            <p className="text-xs text-text-muted">
              {t.batchesPage.totalBatches}
            </p>
            {loading && batches.length === 0 ? (
              <Skeleton className="mt-1.5 h-7 w-12" />
            ) : (
              <p className="mt-1 text-xl font-bold text-text-primary">
                {batches.length}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-border bg-surface p-3 shadow-sm">
            <p className="text-xs text-text-muted">
              {t.batchesPage.activeBatches}
            </p>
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
          placeholder={t.batchesPage.searchPlaceholder}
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
                {t.common.noBatchesFound}
              </p>
              <p className="mt-1 text-xs text-text-muted">
                {t.batchesPage.noBatchesHint}
              </p>
            </div>
          </LoadingReveal>
        ) : (
          <LoadingReveal>
            <section className="space-y-3.5">
              {filteredBatches.map((batch, index) => (
                <motion.article
                  key={batch.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.04 }}
                  className="rounded-2xl border border-border bg-surface p-4 shadow-sm transition hover:border-primary/35"
                >
                  {/* Batch Card Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary">
                        <Layers size={18} />
                      </span>

                      <div className="min-w-0">
                        <h2 className="truncate text-base font-bold text-text-primary">
                          {batch.batchName}
                        </h2>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-text-muted">
                          <Clock size={12} className="shrink-0 text-primary" />
                          <span dir="ltr">
                            {formatTime(batch.startTime, language)} –{" "}
                            {formatTime(batch.endTime, language)}
                          </span>
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        batch.isActive
                          ? "border border-emerald-200/80 bg-emerald-50 text-emerald-700"
                          : "bg-surface-muted text-text-muted"
                      }`}
                    >
                      {batch.isActive
                        ? t.batchesPage.active
                        : t.batchesPage.inactive}
                    </span>
                  </div>

                  {/* Stats Row */}
                  <div className="mt-3.5 grid grid-cols-2 gap-2.5 border-t border-border pt-3.5">
                    <div className="flex items-center gap-2.5 rounded-xl bg-background/70 px-3 py-2">
                      <Users size={15} className="shrink-0 text-primary" />
                      <div className="min-w-0">
                        <p className="truncate text-[10px] font-medium text-text-muted">
                          {t.common.students}
                        </p>
                        <p className="text-sm font-bold tabular-nums text-text-primary">
                          {batch.studentCount}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 rounded-xl bg-background/70 px-3 py-2">
                      <GraduationCap
                        size={15}
                        className="shrink-0 text-primary"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-[10px] font-medium text-text-muted">
                          {t.batchesPage.assignedTeachers}
                        </p>
                        <p className="text-sm font-bold tabular-nums text-text-primary">
                          {batch.teachers.length}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Assigned Teachers Structured Section */}
                  <div className="mt-3 rounded-xl border border-border/80 bg-surface-muted/45 p-3">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <p className="text-[11px] font-semibold text-text-secondary">
                        {t.batchesPage.assignedTeachers}
                      </p>
                      <span className="rounded-full bg-surface px-2 py-0.5 text-[10px] font-semibold text-primary">
                        {batch.teachers.length}{" "}
                        {batch.teachers.length === 1
                          ? t.batchesPage.teachersAssignedSuffix
                          : t.batchesPage.teachersPluralAssignedSuffix}
                      </span>
                    </div>

                    {batch.teachers.length === 0 ? (
                      <div className="flex items-center gap-2 rounded-lg border border-dashed border-border bg-surface px-3 py-2 text-xs text-text-muted">
                        <UserX size={14} className="shrink-0 text-text-muted" />
                        <span>{t.batchesPage.noTeachersAssigned}</span>
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {batch.teachers.map((teacher) => (
                          <div
                            key={teacher.id}
                            className="inline-flex max-w-full items-center gap-2 rounded-full border border-border bg-surface py-1 pe-3 ps-1 shadow-2xs"
                          >
                            {teacher.profileImage ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={teacher.profileImage}
                                alt={teacher.fullName}
                                className="h-6 w-6 shrink-0 rounded-full object-cover"
                              />
                            ) : (
                              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-white">
                                {getTeacherInitials(teacher.fullName)}
                              </span>
                            )}
                            <span className="truncate text-xs font-medium text-text-primary">
                              {teacher.fullName}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Card Actions */}
                  <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-border/70 pt-3">
                    <button
                      type="button"
                      onClick={() => void openEditModal(batch)}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-primary transition hover:bg-primary-light/60"
                    >
                      <Pencil size={13} />
                      {t.common.edit}
                    </button>

                    <div className="flex items-center gap-2">
                      <Link
                        href={`/super-admin/batches/${batch.id}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-primary-light/70 px-3 py-1.5 text-xs font-semibold text-primary transition hover:bg-primary-light"
                      >
                        {t.batchesPage.manageBatch}
                        <ArrowUpRight size={13} />
                      </Link>

                      <button
                        type="button"
                        onClick={() => setBatchToDelete(batch)}
                        aria-label={`${t.common.delete} ${batch.batchName}`}
                        title={t.common.delete}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-text-muted transition hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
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

      {/* DELETE BATCH MODAL */}
      <DeleteBatchModal
        batch={batchToDelete}
        onClose={() => setBatchToDelete(null)}
        onConfirm={deleteBatch}
      />
    </div>
  );
}
