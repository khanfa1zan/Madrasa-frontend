"use client";

import { useState } from "react";
import { Trash2, X } from "lucide-react";
import LoadingButton from "@/components/ui/LoadingButton";

interface DeleteBatchModalProps {
  batch: { id: number; batchName: string } | null;
  onClose: () => void;
  onConfirm: (batchId: number) => Promise<void>;
}

/** Confirmation dialog for soft-deleting a batch without removing historical records. */
export default function DeleteBatchModal({
  batch,
  onClose,
  onConfirm,
}: DeleteBatchModalProps) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  if (!batch) return null;

  async function handleConfirm() {
    if (!batch || deleting) return;

    setDeleting(true);
    setError("");

    try {
      await onConfirm(batch.id);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete batch.",
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onClick={() => !deleting && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-batch-title"
        className="w-full max-w-sm rounded-2xl bg-surface p-5 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
            <Trash2 size={22} />
          </div>

          <button
            type="button"
            disabled={deleting}
            onClick={onClose}
            aria-label="Close confirmation dialog"
            className="rounded-lg p-1 text-text-muted transition hover:bg-surface-muted disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        <h2
          id="delete-batch-title"
          className="mt-4 text-lg font-bold text-text-primary"
        >
          Delete Batch?
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-text-muted">
          Are you sure you want to delete{" "}
          <span className="font-semibold text-text-primary">
            {batch.batchName}
          </span>
          ? It will be removed from active batch lists while preserving
          associated student, attendance, and fee records.
        </p>

        {error && (
          <p className="mt-3 rounded-lg bg-red-50 p-2.5 text-xs text-red-600">
            {error}
          </p>
        )}

        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="rounded-xl border border-border py-2.5 text-sm font-semibold text-text-primary transition hover:bg-surface-muted disabled:opacity-50"
          >
            Cancel
          </button>

          <LoadingButton
            type="button"
            onClick={handleConfirm}
            isLoading={deleting}
            loadingText="Deleting..."
            className="rounded-xl bg-red-600 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
          >
            Delete
          </LoadingButton>
        </div>
      </div>
    </div>
  );
}
