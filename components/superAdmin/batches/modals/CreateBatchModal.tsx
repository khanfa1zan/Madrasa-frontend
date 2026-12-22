"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { apiRequest } from "@/lib/api/api-client";
import LoadingButton from "@/components/ui/LoadingButton";
import { ListSkeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/providers/ToastProvider";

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
  teacher: BatchTeacher | null;
}

interface CreateBatchModalProps {
  onClose: () => void;
  onCreated: () => void | Promise<void>;
}

const initialForm = {
  batchName: "",
  startTime: "",
  endTime: "",
};

export default function CreateBatchModal({
  onClose,
  onCreated,
}: CreateBatchModalProps) {
  const { showToast } = useToast();
  const [form, setForm] = useState(initialForm);
  const [teachers, setTeachers] = useState<BatchTeacher[]>([]);
  const [existingBatchNames, setExistingBatchNames] = useState<string[]>([]);
  const [selectedTeacherId, setSelectedTeacherId] = useState<number | null>(
    null,
  );
  const [teacherLoading, setTeacherLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [assignedBatches, setAssignedBatches] = useState<number[]>([]);

  useEffect(() => {
    async function fetchData() {
      try {
        const [teachersResult, batchesResult] = await Promise.all([
          apiRequest<BatchTeacher[]>("/api/users/teachers"),
          apiRequest<Batch[]>("/api/batches"),
        ]);
        setTeachers(teachersResult);
        setExistingBatchNames(
          batchesResult.map((batch) => batch.batchName.trim().toLowerCase()),
        );
        setAssignedBatches(
          batchesResult
            .filter((batch) => batch.teacher !== null)
            .map((batch) => batch.teacher!.id),
        );
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load teachers.",
        );
      } finally {
        setTeacherLoading(false);
      }
    }

    void fetchData();
  }, []);

  function handleTeacherChange(teacherId: number | null) {
    setSelectedTeacherId(teacherId);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setError("");

    if (selectedTeacherId === null) {
      setError("Select one teacher.");
      return;
    }

    if (
      existingBatchNames.includes(form.batchName.trim().toLowerCase())
    ) {
      setError(
        `A batch named "${form.batchName.trim()}" already exists. Please choose a different name.`,
      );
      return;
    }

    if (form.startTime >= form.endTime) {
      setError("End time must be after start time.");
      return;
    }

    try {
      setSaving(true);

      await apiRequest<Batch>("/api/batches", {
        method: "POST",
        body: JSON.stringify({
          batchName: form.batchName.trim(),
          startTime: `${form.startTime}:00`,
          endTime: `${form.endTime}:00`,
          teacherId: selectedTeacherId,
        }),
      });

      showToast({
        variant: "success",
        title: "Batch created",
        description: `${form.batchName.trim()} has been added.`,
      });

      await onCreated();
      onClose();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to create batch.";
      setError(message);
      showToast({
        variant: "error",
        title: "Unable to create batch",
        description: message,
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-surface p-5 shadow-xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-bold text-text-primary">Create Batch</h2>

          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="text-xl text-text-muted disabled:opacity-50"
            aria-label="Close modal"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-text-primary">
              Batch Name
            </label>
            <input
              required
              value={form.batchName}
              onChange={(event) =>
                setForm({ ...form, batchName: event.target.value })
              }
              placeholder="e.g. Batch 1"
              className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-text-primary">
                Start Time
              </label>
              <input
                required
                type="time"
                value={form.startTime}
                onChange={(event) =>
                  setForm({ ...form, startTime: event.target.value })
                }
                className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-text-primary">
                End Time
              </label>
              <input
                required
                type="time"
                value={form.endTime}
                onChange={(event) =>
                  setForm({ ...form, endTime: event.target.value })
                }
                className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-text-primary">
              Assign Teacher
            </label>

            {teacherLoading ? (
              <div className="h-11 w-full animate-pulse rounded-xl border border-border bg-background" />
            ) : teachers.length === 0 ? (
              <p className="rounded-lg bg-background p-3 text-sm text-text-muted">
                No active teachers available.
              </p>
            ) : (
              <select
                value={selectedTeacherId ?? ""}
                onChange={(e) =>
                  handleTeacherChange(
                    e.target.value ? Number(e.target.value) : null,
                  )
                }
                className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary"
              >
                <option value="">Select a teacher</option>
                {teachers.map((teacher) => (
                  <option key={teacher.id} value={teacher.id}>
                    {teacher.fullName}
                  </option>
                ))}
              </select>
            )}
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="flex-1 rounded-xl border border-border py-2.5 text-sm font-semibold text-text-primary disabled:opacity-50"
            >
              Cancel
            </button>

            <LoadingButton
              type="submit"
              isLoading={saving}
              loadingText="Creating..."
              disabled={
                teacherLoading ||
                teachers.length === 0 ||
                selectedTeacherId === null
              }
              className="flex-1 rounded-xl bg-primary py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              Create Batch
            </LoadingButton>
          </div>
        </form>
      </div>
    </div>
  );
}
