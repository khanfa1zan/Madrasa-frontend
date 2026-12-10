"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { apiRequest } from "@/lib/api/api-client";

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

interface EditBatchModalProps {
  batch: Batch;
  onClose: () => void;
  onUpdated: () => void | Promise<void>;
}

export default function EditBatchModal({
  batch,
  onClose,
  onUpdated,
}: EditBatchModalProps) {
  const [form, setForm] = useState({
    batchName: batch.batchName,
    startTime: batch.startTime.slice(0, 5),
    endTime: batch.endTime.slice(0, 5),
  });

  const [teachers, setTeachers] = useState<BatchTeacher[]>([]);
  const [selectedTeacherIds, setSelectedTeacherIds] = useState<number[]>(
    batch.teachers.map((teacher) => teacher.id),
  );
  const [teacherLoading, setTeacherLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchTeachers() {
      try {
        const result = await apiRequest<BatchTeacher[]>("/api/users/teachers");
        setTeachers(result);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load teachers.",
        );
      } finally {
        setTeacherLoading(false);
      }
    }

    void fetchTeachers();
  }, []);

  function toggleTeacher(teacherId: number) {
    setSelectedTeacherIds((current) =>
      current.includes(teacherId)
        ? current.filter((id) => id !== teacherId)
        : [...current, teacherId],
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (selectedTeacherIds.length === 0) {
      setError("Select at least one teacher.");
      return;
    }

    if (form.startTime >= form.endTime) {
      setError("End time must be after start time.");
      return;
    }

    try {
      setSaving(true);

      await apiRequest<Batch>(`/api/batches/${batch.id}`, {
        method: "PUT",
        body: JSON.stringify({
          batchName: form.batchName.trim(),
          startTime: `${form.startTime}:00`,
          endTime: `${form.endTime}:00`,
          teacherIds: selectedTeacherIds,
        }),
      });

      await onUpdated();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update batch.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-surface p-5 shadow-xl">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-lg font-bold text-text-primary">Edit Batch</h2>

          <button
            type="button"
            onClick={onClose}
            className="text-xl text-text-muted"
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
            <label className="mb-2 block text-sm font-medium text-text-primary">
              Assign Teachers
            </label>

            {teacherLoading ? (
              <p className="text-sm text-text-muted">Loading teachers...</p>
            ) : teachers.length === 0 ? (
              <p className="rounded-lg bg-background p-3 text-sm text-text-muted">
                No active teachers available.
              </p>
            ) : (
              <div className="max-h-40 space-y-2 overflow-y-auto rounded-xl border border-border p-3">
                {teachers.map((teacher) => (
                  <label
                    key={teacher.id}
                    className="flex cursor-pointer items-center gap-3 text-sm text-text-primary"
                  >
                    <input
                      type="checkbox"
                      checked={selectedTeacherIds.includes(teacher.id)}
                      onChange={() => toggleTeacher(teacher.id)}
                      className="h-4 w-4 accent-primary"
                    />
                    {teacher.fullName}
                  </label>
                ))}
              </div>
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
              onClick={onClose}
              className="flex-1 rounded-xl border border-border py-2.5 text-sm font-semibold text-text-primary"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving || teacherLoading || teachers.length === 0}
              className="flex-1 rounded-xl bg-primary py-2.5 text-sm font-semibold text-white disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
    