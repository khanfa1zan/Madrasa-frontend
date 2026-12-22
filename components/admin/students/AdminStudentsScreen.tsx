"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { apiRequest } from "@/lib/api/api-client";
import {
  DashboardSkeleton,
  LoadingReveal,
  Skeleton,
} from "@/components/ui/Skeleton";
import { useLanguage } from "@/providers/LanguageProvider";
import { useToast } from "@/providers/ToastProvider";
import AdminAddStudentModal, {
  type AdminAddStudentData,
} from "./AdminAddStudentModal";
import AdminEditStudentModal, {
  type AdminEditStudentData,
} from "./AdminEditStudentModal";
import AdminDeleteStudentModal from "./AdminDeleteStudentModal";
import AdminStudentQRModal from "./AdminStudentQRModal";

export interface AdminStudent {
  id: number;
  rollNumber: string;
  fullName: string;
  address: string;
  parentWhatsApp: string;
  gender: "BOY" | "GIRL";
  qrToken: string;
  batchId?: number;
  isActive?: boolean;
  createdAt?: string;
}

interface Batch {
  id: number;
  batchName: string;
  startTime: string;
  endTime: string;
  active: boolean;
}

interface StudentResponse {
  id: number;
  fullName: string;
  address: string;
  parentWhatsapp: string;
  batchId: number;
  gender: "BOY" | "GIRL";
  qrToken: string;
  isActive: boolean;
  createdAt: string;
}

interface UploadUrlResponse {
  workerUrl: string;
  objectKey: string;
  uploadTicket: string;
  contentType: string;
  expiresInSeconds: number;
}

type StudentFileType = "STUDENT_PHOTO" | "AADHAR_FRONT" | "AADHAR_BACK";

interface PendingStudentUpload {
  student: StudentResponse;
  batchId: number;
  data: AdminAddStudentData;
  uploadedFiles: Partial<Record<StudentFileType, File>>;
}

export default function AdminStudentsScreen() {
  const { t, language } = useLanguage();
  const { showToast } = useToast();
  const searchParams = useSearchParams();
  const router = useRouter();

  const pendingStudentRef = useRef<PendingStudentUpload | null>(null);
  const batchIdFromUrl = Number(searchParams.get("batchId"));

  const [batches, setBatches] = useState<Batch[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState<number | null>(null);
  const [students, setStudents] = useState<AdminStudent[]>([]);
  const [search, setSearch] = useState("");
  const [loadingBatches, setLoadingBatches] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [error, setError] = useState("");

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editStudent, setEditStudent] = useState<AdminEditStudentData | null>(null);
  const [deleteStudentId, setDeleteStudentId] = useState<number | null>(null);
  const [qrStudent, setQrStudent] = useState<AdminStudent | null>(null);

  useEffect(() => {
    let active = true;
    async function fetchBatches() {
      try {
        setLoadingBatches(true);
        setError("");
        const response = await apiRequest<Batch[]>("/api/batches/active");
        if (!active) return;
        setBatches(response);
        const validBatch = response.some((b) => b.id === batchIdFromUrl);
        const initialBatchId = validBatch ? batchIdFromUrl : (response[0]?.id ?? null);
        setSelectedBatchId(initialBatchId);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : t.studentsPage.failedLoadBatches);
      } finally {
        if (active) setLoadingBatches(false);
      }
    }
    fetchBatches();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (selectedBatchId === null) { setStudents([]); return; }
    let active = true;
    async function fetchStudents() {
      try {
        setLoadingStudents(true);
        setError("");
        setSearch("");
        const response = await apiRequest<StudentResponse[]>(
          `/api/students/batch/${selectedBatchId}`,
        );
        if (!active) return;
        const sorted = [...response].sort((a, b) => {
          const diff = Date.parse(b.createdAt) - Date.parse(a.createdAt);
          return Number.isFinite(diff) && diff !== 0 ? diff : b.id - a.id;
        });
        setStudents(
          sorted.map((s) => ({
            id: s.id,
            rollNumber: `ST${String(s.id).padStart(3, "0")}`,
            fullName: s.fullName,
            address: s.address,
            parentWhatsApp: s.parentWhatsapp,
            gender: s.gender,
            qrToken: s.qrToken,
            batchId: s.batchId,
            isActive: s.isActive,
            createdAt: s.createdAt,
          })),
        );
      } catch (err) {
        if (!active) return;
        setStudents([]);
        setError(err instanceof Error ? err.message : t.studentsPage.failedLoadStudents);
      } finally {
        if (active) setLoadingStudents(false);
      }
    }
    fetchStudents();
    return () => { active = false; };
  }, [selectedBatchId]);

  async function uploadStudentFile(
    studentId: number,
    fileType: StudentFileType,
    file: File,
  ) {
    const upload = await apiRequest<UploadUrlResponse>(
      "/api/students/files/upload-url",
      {
        method: "POST",
        body: JSON.stringify({ studentId, fileType, contentType: file.type }),
      },
    );
    const uploadResponse = await fetch(upload.workerUrl, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${upload.uploadTicket}`,
        "Content-Type": upload.contentType,
      },
      body: file,
    });
    if (!uploadResponse.ok) {
      throw new Error(`File upload failed for ${fileType}.`);
    }
    await apiRequest<unknown>("/api/students/files/upload-complete", {
      method: "POST",
      body: JSON.stringify({
        studentId,
        fileType,
        objectKey: upload.objectKey,
        uploadTicket: upload.uploadTicket,
      }),
    });
  }

  async function handleAddStudent(
    data: AdminAddStudentData,
    onProgress?: (statusText: string) => void,
  ) {
    if (selectedBatchId === null) throw new Error("Please select a batch first.");

    let pending = pendingStudentRef.current;

    if (pending) {
      if (pending.batchId !== selectedBatchId) {
        throw new Error("Please select the original batch to complete this student registration.");
      }
      const detailsChanged =
        pending.data.fullName !== data.fullName ||
        pending.data.address !== data.address ||
        pending.data.parentWhatsApp !== data.parentWhatsApp ||
        pending.data.gender !== data.gender;

      if (detailsChanged) {
        onProgress?.("Updating student details...");
        const updated = await apiRequest<StudentResponse>(`/api/students/${pending.student.id}`, {
          method: "PUT",
          body: JSON.stringify({
            fullName: data.fullName,
            address: data.address,
            parentWhatsapp: data.parentWhatsApp.replace(/\s/g, ""),
            batchId: pending.batchId,
            gender: data.gender,
          }),
        });
        pending.student = updated;
      }
      pending.data = data;
    } else {
      onProgress?.(t.studentsPage.creatingStudentProgress);
      const created = await apiRequest<StudentResponse>("/api/students", {
        method: "POST",
        body: JSON.stringify({
          fullName: data.fullName,
          address: data.address,
          parentWhatsapp: data.parentWhatsApp.replace(/\s/g, ""),
          batchId: selectedBatchId,
          gender: data.gender,
          admissionDate: data.admissionDate,
          feeRecords: data.feeRecords ?? [],
        }),
      });
      pending = {
        student: created,
        batchId: selectedBatchId,
        data,
        uploadedFiles: {},
      };
      pendingStudentRef.current = pending;
    }

    const studentId = pending.student.id;
    const files: Array<{ type: StudentFileType; file: File; label: string }> = [
      { type: "STUDENT_PHOTO", file: data.photo, label: "Uploading student photo (1/3)..." },
      { type: "AADHAR_FRONT", file: data.aadhaarFront, label: "Uploading Aadhaar front (2/3)..." },
      { type: "AADHAR_BACK", file: data.aadhaarBack, label: "Uploading Aadhaar back (3/3)..." },
    ];

    for (const item of files) {
      if (pending.uploadedFiles[item.type] === item.file) continue;
      onProgress?.(item.label);
      await uploadStudentFile(studentId, item.type, item.file);
      pending.uploadedFiles[item.type] = item.file;
    }

    const saved: AdminStudent = {
      id: pending.student.id,
      rollNumber: `ST${String(pending.student.id).padStart(3, "0")}`,
      fullName: pending.student.fullName,
      address: pending.student.address,
      parentWhatsApp: pending.student.parentWhatsapp,
      gender: pending.student.gender,
      qrToken: pending.student.qrToken,
      batchId: pending.student.batchId,
      isActive: pending.student.isActive,
      createdAt: pending.student.createdAt,
    };

    pendingStudentRef.current = null;

    setStudents((prev) => [saved, ...prev.filter((s) => s.id !== saved.id)]);
    setSearch("");
    setIsAddOpen(false);

    showToast({
      variant: "success",
      title: t.studentsPage.studentAddedToast,
      description: `${saved.fullName} ${t.studentsPage.studentAddedToastDesc}`,
    });
  }

  async function handleEditStudent(data: AdminEditStudentData): Promise<void> {
    setError("");
    const response = await apiRequest<StudentResponse>(`/api/students/${data.id}`, {
      method: "PUT",
      body: JSON.stringify({
        fullName: data.fullName,
        address: data.address,
        parentWhatsapp: data.parentWhatsApp.replace(/\s/g, ""),
        batchId: data.batchId,
        gender: data.gender,
      }),
    });
    const saved: AdminStudent = {
      id: response.id,
      rollNumber: `ST${String(response.id).padStart(3, "0")}`,
      fullName: response.fullName,
      address: response.address,
      parentWhatsApp: response.parentWhatsapp,
      gender: response.gender,
      qrToken: response.qrToken,
    };
    setStudents((prev) => prev.map((s) => (s.id === saved.id ? saved : s)));
    setEditStudent(null);
    showToast({ variant: "success", title: t.studentsPage.updatedToastTitle, description: saved.fullName });
  }

  async function handleDeleteStudent(): Promise<void> {
    if (deleteStudentId === null) return;
    await apiRequest<void>(`/api/students/${deleteStudentId}`, { method: "DELETE" });
    const deleted = students.find((s) => s.id === deleteStudentId);
    setStudents((prev) => prev.filter((s) => s.id !== deleteStudentId));
    setDeleteStudentId(null);
    if (deleted) {
      showToast({ variant: "success", title: t.studentsPage.removedToastTitle, description: `${deleted.fullName} ${t.studentsPage.removedToastDescSuffix}` });
    }
  }

  const filteredStudents = students.filter((s) => {
    const q = search.toLowerCase();
    return (
      s.fullName.toLowerCase().includes(q) ||
      s.rollNumber.toLowerCase().includes(q) ||
      s.address.toLowerCase().includes(q)
    );
  });

  const deleteStudentName = students.find((s) => s.id === deleteStudentId)?.fullName ?? "";

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">{t.studentsPage.title}</h1>
        <p className="mt-1 text-sm text-text-muted">
          {language === "ur"
            ? "تمام فعال بیچز کے طلبہ دیکھیں اور ان کا انتظام کریں۔"
            : "View and manage students across all active batches."}
        </p>
      </div>

      {/* Batch selector */}
      {!loadingBatches && batches.length > 0 && (
        <div className="space-y-2">
          <label htmlFor="admin-student-batch" className="text-sm font-medium">
            {t.common.selectBatch}
          </label>
          <select
            id="admin-student-batch"
            value={selectedBatchId ?? ""}
            onChange={(e) => {
              const id = Number(e.target.value);
              setSelectedBatchId(id);
              router.replace(`/admin/students?batchId=${id}`);
            }}
            className="w-full rounded-xl border border-border bg-surface px-4 py-3 text-sm outline-none focus:border-primary"
          >
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.batchName}
              </option>
            ))}
          </select>
        </div>
      )}

      {loadingBatches && (
        <div role="status" aria-busy="true" className="space-y-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
      )}

      {!loadingBatches && batches.length === 0 && !error && (
        <p className="text-sm text-text-muted">{t.common.noActiveBatchesFound}</p>
      )}

      {error && <p className="text-sm text-red-500">{error}</p>}

      {!loadingBatches && selectedBatchId !== null && (
        <div className="flex items-center justify-between gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.studentsPage.searchPlaceholder}
            className="min-w-0 flex-1 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-primary"
          />
          <button
            type="button"
            onClick={() => setIsAddOpen(true)}
            className="shrink-0 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
          >
            {t.studentsPage.addStudent}
          </button>
        </div>
      )}

      {loadingStudents ? (
        <DashboardSkeleton variant="students" />
      ) : (
        selectedBatchId !== null && (
          <LoadingReveal>
            {filteredStudents.length === 0 && !error ? (
              <p className="rounded-xl border border-border bg-surface p-6 text-center text-sm text-text-muted">
                {search ? t.studentsPage.noStudentsFound : (language === "ur" ? "اس بیچ میں کوئی طالب علم نہیں۔" : "No students in this batch.")}
              </p>
            ) : (
              <div className="overflow-hidden rounded-xl border border-border bg-surface">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[500px] text-sm">
                    <thead className="bg-surface-muted">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-text-muted">
                          #
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-text-muted">
                          {t.studentsPage.colStudentName}
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-text-muted">
                          {t.studentsPage.colPhone}
                        </th>
                        <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wide text-text-muted">
                          {t.studentsPage.colAction}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredStudents.map((student, index) => (
                        <tr key={student.id} className="hover:bg-surface-muted/40">
                          <td className="px-4 py-3 text-xs text-text-muted">
                            {index + 1}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold">{student.fullName}</p>
                            <p className="text-xs text-text-muted">{student.rollNumber}</p>
                          </td>
                          <td className="px-4 py-3 text-xs text-text-secondary">
                            {student.parentWhatsApp}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => setQrStudent(student)}
                                className="rounded-lg border border-border px-2 py-1.5 text-[10px] font-semibold text-text-secondary hover:bg-surface-muted"
                              >
                                QR
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (selectedBatchId === null) return;
                                  setEditStudent({
                                    id: student.id,
                                    fullName: student.fullName,
                                    address: student.address,
                                    parentWhatsApp: student.parentWhatsApp,
                                    gender: student.gender,
                                    batchId: selectedBatchId,
                                  });
                                }}
                                className="rounded-lg border border-primary/30 px-2 py-1.5 text-[10px] font-semibold text-primary hover:bg-primary/10"
                              >
                                {t.common.edit}
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteStudentId(student.id)}
                                className="rounded-lg border border-red-200 px-2 py-1.5 text-[10px] font-semibold text-red-600 hover:bg-red-50"
                              >
                                {t.common.delete}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="border-t border-border px-4 py-2.5 text-xs text-text-muted">
                  {t.studentsPage.showingPrefix} {filteredStudents.length} {t.studentsPage.of} {students.length} {t.common.students}
                </div>
              </div>
            )}
          </LoadingReveal>
        )
      )}

      {isAddOpen && (
        <AdminAddStudentModal
          isOpen={isAddOpen}
          onClose={() => setIsAddOpen(false)}
          onSubmit={handleAddStudent}
        />
      )}

      {editStudent && (
        <AdminEditStudentModal
          student={editStudent}
          onClose={() => setEditStudent(null)}
          onSubmit={handleEditStudent}
        />
      )}

      {deleteStudentId !== null && (
        <AdminDeleteStudentModal
          studentName={deleteStudentName}
          onClose={() => setDeleteStudentId(null)}
          onConfirm={handleDeleteStudent}
        />
      )}

      {qrStudent && (
        <AdminStudentQRModal
          studentName={qrStudent.fullName}
          rollNumber={qrStudent.rollNumber}
          qrToken={qrStudent.qrToken}
          onClose={() => setQrStudent(null)}
        />
      )}
    </section>
  );
}
