"use client";

import { useEffect, useRef, useState } from "react";
import { apiRequest } from "@/lib/api/api-client";
import {
  DashboardSkeleton,
  LoadingReveal,
  Skeleton,
} from "@/components/ui/Skeleton";
import StudentList from "@/components/teacher/students/StudentList";
import type { AddStudentData } from "@/components/teacher/students/AddStudentModal";
import StudentSuccessModal from "@/components/teacher/students/StudentSuccessModal";
import StudentRemovedToast from "@/components/teacher/students/StudentRemovedToast";
import StudentUpdatedToast from "@/components/teacher/students/StudentUpdatedToast";
import { useSearchParams, useRouter } from "next/navigation";
import { useLanguage } from "@/providers/LanguageProvider";
import type { Student } from "@/components/teacher/students/StudentScreen";

interface Batch {
  id: number;
  batchName: string;
  startTime: string;
  endTime: string;
  active: boolean;
}

interface StudentResponse {
  id: number;
  formNumber: string;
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
  data: AddStudentData;
  uploadedFiles: Partial<Record<StudentFileType, File>>;
}

export default function AdminStudentsScreen() {
  const { t } = useLanguage();
  const pendingStudentRef = useRef<PendingStudentUpload | null>(null);
  const searchParams = useSearchParams();
  const router = useRouter();

  const batchIdFromUrl = Number(searchParams.get("batchId"));

  const [batches, setBatches] = useState<Batch[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState<number | null>(null);

  const [students, setStudents] = useState<Student[]>([]);
  const [search, setSearch] = useState("");

  const [loadingBatches, setLoadingBatches] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [error, setError] = useState("");

  const [successStudent, setSuccessStudent] = useState<Student | null>(null);
  const [deletedStudent, setDeletedStudent] = useState<Student | null>(null);
  const [updatedStudent, setUpdatedStudent] = useState<Student | null>(null);

  const updateTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const deleteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Fetch all active batches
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
        const initialBatchId = validBatch
          ? batchIdFromUrl
          : (response[0]?.id ?? null);

        setSelectedBatchId(initialBatchId);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : t.studentsPage.failedLoadBatches,
        );
      } finally {
        if (active) setLoadingBatches(false);
      }
    }

    fetchBatches();

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch students whenever selected batch changes
  useEffect(() => {
    if (selectedBatchId === null) {
      setStudents([]);
      return;
    }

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
            formNumber: s.formNumber,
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
        setError(
          err instanceof Error
            ? err.message
            : t.studentsPage.failedLoadStudents,
        );
      } finally {
        if (active) setLoadingStudents(false);
      }
    }

    fetchStudents();

    return () => {
      active = false;
    };
  }, [selectedBatchId, t.studentsPage.failedLoadStudents]);

  // Cleanup timers
  useEffect(() => {
    return () => {
      if (updateTimerRef.current) clearTimeout(updateTimerRef.current);
      if (deleteTimerRef.current) clearTimeout(deleteTimerRef.current);
    };
  }, []);

  function clearUpdateTimer() {
    if (updateTimerRef.current) {
      clearTimeout(updateTimerRef.current);
      updateTimerRef.current = null;
    }
  }

  // Upload student file to Cloudflare R2
  async function uploadStudentFile(
    studentId: number,
    fileType: StudentFileType,
    file: File,
  ) {
    const upload = await apiRequest<UploadUrlResponse>(
      "/api/students/files/upload-url",
      {
        method: "POST",
        body: JSON.stringify({
          studentId,
          fileType,
          contentType: file.type,
        }),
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
      const messages: Record<string, string> = {
        STUDENT_PHOTO: "Student photo upload failed.",
        AADHAR_FRONT: "Aadhaar front upload failed.",
        AADHAR_BACK: "Aadhaar back upload failed.",
      };

      throw new Error(
        `${messages[fileType]} Please check the file format and internet connection, then retry.`,
      );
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

  // Add student
  async function handleAddStudent(
    data: AddStudentData,
    onProgress?: (statusText: string) => void,
  ) {
    if (selectedBatchId === null) {
      throw new Error("Please select a batch first.");
    }

    let pending = pendingStudentRef.current;

    if (pending) {
      if (pending.batchId !== selectedBatchId) {
        throw new Error(
          "Please select the original batch to complete this student registration.",
        );
      }

      const detailsChanged =
        pending.data.formNumber !== data.formNumber ||
        pending.data.fullName !== data.fullName ||
        pending.data.address !== data.address ||
        pending.data.parentWhatsApp !== data.parentWhatsApp ||
        pending.data.gender !== data.gender;

      if (detailsChanged) {
        onProgress?.("Updating student details...");

        const updated = await apiRequest<StudentResponse>(
          `/api/students/${pending.student.id}`,
          {
            method: "PUT",
            body: JSON.stringify({
              formNumber: data.formNumber.trim(),
              fullName: data.fullName,
              address: data.address,
              parentWhatsapp: data.parentWhatsApp.replace(/\s/g, ""),
              batchId: pending.batchId,
              gender: data.gender,
            }),
          },
        );

        pending.student = updated;
      }

      pending.data = data;
    } else {
      onProgress?.(t.studentsPage.creatingStudentProgress);

      const created = await apiRequest<StudentResponse>("/api/students", {
        method: "POST",
        body: JSON.stringify({
          formNumber: data.formNumber.trim(),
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

    const files: Array<{
      type: StudentFileType;
      file: File;
      label: string;
    }> = [
      {
        type: "STUDENT_PHOTO",
        file: data.photo,
        label: t.studentsPage.uploadingPhotoProgress,
      },
      {
        type: "AADHAR_FRONT",
        file: data.aadhaarFront,
        label: t.studentsPage.uploadingAadhaarFrontProgress,
      },
      {
        type: "AADHAR_BACK",
        file: data.aadhaarBack,
        label: t.studentsPage.uploadingAadhaarBackProgress,
      },
    ];

    for (const item of files) {
      if (pending.uploadedFiles[item.type] === item.file) continue;

      onProgress?.(item.label);

      await uploadStudentFile(studentId, item.type, item.file);

      pending.uploadedFiles[item.type] = item.file;
    }

    const saved: Student = {
      id: pending.student.id,
      formNumber: pending.student.formNumber,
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
    setSuccessStudent(saved);
  }

  // Edit student
  async function handleEditStudent(updated: Student): Promise<void> {
    if (selectedBatchId === null) {
      throw new Error("Please select a batch first.");
    }

    setError("");

    try {
      const response = await apiRequest<StudentResponse>(
        `/api/students/${updated.id}`,
        {
          method: "PUT",
          body: JSON.stringify({
            formNumber: updated.formNumber.trim(),
            fullName: updated.fullName,
            address: updated.address,
            parentWhatsapp: updated.parentWhatsApp.replace(/\s/g, ""),
            batchId: selectedBatchId,
            gender: updated.gender,
          }),
        },
      );

      const saved: Student = {
        id: response.id,
        formNumber: response.formNumber,
        fullName: response.fullName,
        address: response.address,
        parentWhatsApp: response.parentWhatsapp,
        gender: response.gender,
        qrToken: response.qrToken,
        batchId: response.batchId,
        isActive: response.isActive,
        createdAt: response.createdAt,
      };

      setStudents((prev) => prev.map((s) => (s.id === saved.id ? saved : s)));

      clearUpdateTimer();
      setUpdatedStudent(saved);

      updateTimerRef.current = setTimeout(() => {
        setUpdatedStudent(null);
        updateTimerRef.current = null;
      }, 3000);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : t.studentsPage.failedUpdateStudent;

      setError(message);
      throw new Error(message);
    }
  }

  // Delete student
  async function handleDeleteStudent(studentId: number): Promise<void> {
    const deleted = students.find((s) => s.id === studentId);
    if (!deleted) return;

    setError("");

    try {
      await apiRequest<void>(`/api/students/${studentId}`, {
        method: "DELETE",
      });

      setStudents((prev) => prev.filter((s) => s.id !== studentId));

      if (deleteTimerRef.current) clearTimeout(deleteTimerRef.current);

      setDeletedStudent(deleted);

      deleteTimerRef.current = setTimeout(() => {
        setDeletedStudent(null);
        deleteTimerRef.current = null;
      }, 3000);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : t.studentsPage.failedDeleteStudent;

      setError(message);
      throw new Error(message);
    }
  }

  // Search students by form number, name or address
  const filteredStudents = students.filter((s) => {
    const q = search.toLowerCase();

    return (
      s.formNumber.toLowerCase().includes(q) ||
      s.fullName.toLowerCase().includes(q) ||
      s.address.toLowerCase().includes(q)
    );
  });

  const selectedBatch = batches.find((b) => b.id === selectedBatchId);

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">
          {selectedBatch
            ? `${selectedBatch.batchName} ${t.studentsPage.studentsHeadingSuffix}`
            : t.studentsPage.title}
        </h1>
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
            {batches.map((batch) => (
              <option key={batch.id} value={batch.id}>
                {batch.batchName}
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
        <p className="text-sm text-text-muted">
          {t.common.noActiveBatchesFound}
        </p>
      )}

      {error && <p className="text-sm text-red-500">{error}</p>}

      {loadingStudents ? (
        <DashboardSkeleton variant="students" />
      ) : (
        selectedBatchId !== null && (
          <LoadingReveal>
            <StudentList
              displayMode="teacher"
              totalCount={students.length}
              students={filteredStudents}
              search={search}
              onSearchChange={setSearch}
              onAddStudent={handleAddStudent}
              onEditStudent={handleEditStudent}
              onDeleteStudent={handleDeleteStudent}
              batchName={selectedBatch?.batchName}
            />
          </LoadingReveal>
        )
      )}

      {successStudent && (
        <StudentSuccessModal
          student={successStudent}
          onClose={() => setSuccessStudent(null)}
        />
      )}

      {deletedStudent && (
        <StudentRemovedToast
          studentName={deletedStudent.fullName}
          onDismiss={() => {
            setDeletedStudent(null);

            if (deleteTimerRef.current) {
              clearTimeout(deleteTimerRef.current);
              deleteTimerRef.current = null;
            }
          }}
        />
      )}

      {updatedStudent && (
        <StudentUpdatedToast studentName={updatedStudent.fullName} />
      )}
    </section>
  );
}
