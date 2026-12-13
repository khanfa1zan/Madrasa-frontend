"use client";

import { useEffect, useState } from "react";
import LoadingButton from "@/components/ui/LoadingButton";
import type { Student } from "@/components/teacher/students/StudentScreen";

interface EditStudentModalProps {
  student: Student | null;
  onClose: () => void;
  onSave: (updatedStudent: Student) => Promise<void>;
}

export default function EditStudentModal({
  student,
  onClose,
  onSave,
}: EditStudentModalProps) {
  const [fullName, setFullName] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [gender, setGender] = useState<"BOY" | "GIRL">("BOY");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (student) {
      setFullName(student.fullName);
      setAddress(student.address);
      setPhone(student.parentWhatsApp.replace("+91 ", ""));
      setGender(student.gender);
      setError("");
    }
  }, [student]);

  if (!student) return null;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!student || saving) return;

    if (!/^[6-9]\d{9}$/.test(phone)) {
      setError("Enter a valid 10-digit Indian mobile number.");
      return;
    }

    if (!fullName.trim() || !address.trim()) {
      setError("Name and address are required.");
      return;
    }

    setError("");
    setSaving(true);

    try {
      await onSave({
        ...student,
        fullName: fullName.trim(),
        address: address.trim(),
        parentWhatsApp: `+91 ${phone}`,
        gender,
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update student.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={() => !saving && onClose()}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-xl bg-surface shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between bg-primary px-5 py-4 text-white">
          <div>
            <h2 className="text-lg font-semibold">Edit Student Details</h2>
            <p className="mt-1 text-xs text-primary-light">
              Update student information
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="text-2xl disabled:opacity-50"
          >
            ×
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="max-h-[75vh] space-y-4 overflow-y-auto p-5"
        >
          <div>
            <label className="mb-2 block text-sm font-semibold">
              Full Name
            </label>
            <input
              required
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              className="w-full rounded-xl bg-surface-muted px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">Gender</label>
            <select
              value={gender}
              onChange={(event) =>
                setGender(event.target.value as "BOY" | "GIRL")
              }
              className="w-full rounded-xl bg-surface-muted px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="BOY">Boy</option>
              <option value="GIRL">Girl</option>
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">Address</label>
            <textarea
              required
              rows={3}
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              className="w-full resize-none rounded-xl bg-surface-muted px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold">
              Parent WhatsApp / Contact
            </label>
            <div className="flex overflow-hidden rounded-xl bg-surface-muted">
              <span className="bg-border px-4 py-3 text-sm font-semibold">
                +91
              </span>
              <input
                required
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={phone}
                onChange={(event) =>
                  setPhone(event.target.value.replace(/\D/g, ""))
                }
                className="min-w-0 flex-1 bg-transparent px-4 py-3 text-sm outline-none"
              />
            </div>
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="grid grid-cols-2 gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl bg-surface-muted py-3 text-sm font-semibold disabled:opacity-50"
            >
              Cancel
            </button>

            <LoadingButton
              type="submit"
              isLoading={saving}
              loadingText="Updating..."
              className="rounded-xl bg-primary py-3 text-sm font-semibold text-white hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              Save Changes
            </LoadingButton>
          </div>
        </form>
      </div>
    </div>
  );
}
