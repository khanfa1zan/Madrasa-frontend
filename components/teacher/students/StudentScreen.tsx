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
import { useSearchParams, useRouter } from "next/navigation";
import StudentUpdatedToast from "@/components/teacher/students/StudentUpdatedToast";
import { useLanguage } from "@/providers/LanguageProvider";

export interface Student {
  id: number;
  formNumber: string;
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

export default function StudentScreen() {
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

  // Fetch teacher's assigned batches
  useEffect(() => {
    let active = true;

    async function fetchBatches() {
      try {
        setLoadingBatches(true);
        setError("");

        const response = await apiRequest<Batch[]>("/api/batches/my");

        if (!active) return;

        setBatches(response);

        const validBatch = response.some(
          (batch) => batch.id === batchIdFromUrl,
        );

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
  }, []);

  // Fetch students whenever the selected batch changes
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

        const sortedStudents = [...response].sort((a, b) => {
          const timeDiff = Date.parse(b.createdAt) - Date.parse(a.createdAt);
          return Number.isFinite(timeDiff) && timeDiff !== 0
            ? timeDiff
            : b.id - a.id;
        });

        const mappedStudents: Student[] = sortedStudents.map((student) => ({
          id: student.id,
          formNumber: student.formNumber,
          fullName: student.fullName,
          address: student.address,
          parentWhatsApp: student.parentWhatsapp,
          gender: student.gender,
          qrToken: student.qrToken,
          batchId: student.batchId,
          isActive: student.isActive,
          createdAt: student.createdAt,
        }));

        setStudents(mappedStudents);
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
  }, [selectedBatchId]);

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

  // Edit student
  async function handleEditStudent(updatedStudent: Student): Promise<void> {
    if (selectedBatchId === null) {
      throw new Error("Please select a batch first.");
    }

    setError("");

    try {
      const response = await apiRequest<StudentResponse>(
        `/api/students/${updatedStudent.id}`,
        {
          method: "PUT",
          body: JSON.stringify({
            formNumber: updatedStudent.formNumber.trim(),
            fullName: updatedStudent.fullName,
            address: updatedStudent.address,
            parentWhatsapp: updatedStudent.parentWhatsApp.replace(/\s/g, ""),
            batchId: selectedBatchId,
            gender: updatedStudent.gender,
          }),
        },
      );

      const savedStudent: Student = {
        id: response.id,
        formNumber: response.formNumber,
        fullName: response.fullName,
        address: response.address,
        parentWhatsApp: response.parentWhatsapp,
        gender: response.gender,
        qrToken: response.qrToken,
      };

      setStudents((previous) =>
        previous.map((student) =>
          student.id === savedStudent.id ? savedStudent : student,
        ),
      );

      clearUpdateTimer();
      setUpdatedStudent(savedStudent);

      updateTimerRef.current = setTimeout(() => {
        setUpdatedStudent(null);
        updateTimerRef.current = null;
      }, 3000);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to update student.";

      setError(message);
      throw new Error(message);
    }
  }

  // Upload student files to Cloudflare R2
  async function uploadStudentFile(
    studentId: number,
    fileType: "STUDENT_PHOTO" | "AADHAR_FRONT" | "AADHAR_BACK",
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

      // Admission date and historical fees are immutable after creation.
      const admissionDateChanged =
        pending.data.admissionDate !== data.admissionDate;

      const feeRecordsChanged =
        JSON.stringify(pending.data.feeRecords ?? []) !==
        JSON.stringify(data.feeRecords ?? []);

      if (admissionDateChanged || feeRecordsChanged) {
        throw new Error(
          "Admission date and historical fee records cannot be changed during registration retry.",
        );
      }

      // Update student details without creating another student.
      const detailsChanged =
        pending.data.formNumber !== data.formNumber ||
        pending.data.fullName !== data.fullName ||
        pending.data.address !== data.address ||
        pending.data.parentWhatsApp !== data.parentWhatsApp ||
        pending.data.gender !== data.gender;

      if (detailsChanged) {
        onProgress?.("Updating student details...");

        const updatedStudent = await apiRequest<StudentResponse>(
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

        pending.student = updatedStudent;
      }

      pending.data = data;
    } else {
      onProgress?.(t.studentsPage.creatingStudentProgress);

      const createdStudent = await apiRequest<StudentResponse>(
        "/api/students",
        {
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
        },
      );

      pending = {
        student: createdStudent,
        batchId: selectedBatchId,
        data,
        uploadedFiles: {},
      };

      // Save immediately so retries reuse this student ID.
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
        label: "Uploading student photo (1/3)...",
      },
      {
        type: "AADHAR_FRONT",
        file: data.aadhaarFront,
        label: "Uploading Aadhaar front (2/3)...",
      },
      {
        type: "AADHAR_BACK",
        file: data.aadhaarBack,
        label: "Uploading Aadhaar back (3/3)...",
      },
    ];

    for (const item of files) {
      // Skip only if this exact selected File was uploaded successfully.
      if (pending.uploadedFiles[item.type] === item.file) {
        continue;
      }

      onProgress?.(item.label);

      await uploadStudentFile(studentId, item.type, item.file);

      // Mark successful only after upload-complete succeeds.
      pending.uploadedFiles[item.type] = item.file;
    }

    const savedStudent: Student = {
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

    setStudents((previous) => [
      savedStudent,
      ...previous.filter((student) => student.id !== savedStudent.id),
    ]);

    setSearch("");
    setSuccessStudent(savedStudent);
  }

  // Delete student using backend API
  async function handleDeleteStudent(studentId: number): Promise<void> {
    const deleted = students.find((student) => student.id === studentId);

    if (!deleted) return;

    setError("");

    try {
      await apiRequest<void>(`/api/students/${studentId}`, {
        method: "DELETE",
      });

      setStudents((previous) =>
        previous.filter((student) => student.id !== studentId),
      );

      if (deleteTimerRef.current) {
        clearTimeout(deleteTimerRef.current);
      }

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

  const filteredStudents = students.filter((student) => {
    const query = search.toLowerCase();

    return (
      student.fullName.toLowerCase().includes(query) ||
      student.address.toLowerCase().includes(query)
    );
  });

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">{t.studentsPage.title}</h1>
        <p className="mt-1 text-sm text-text-muted">
          {t.studentsPage.teacherSubtitle}
        </p>
      </div>

      {/* Batch selector */}
      {!loadingBatches && batches.length > 0 && (
        <div className="space-y-2">
          <label htmlFor="student-batch" className="text-sm font-medium">
            {t.common.selectBatch}
          </label>

          <select
            id="student-batch"
            value={selectedBatchId ?? ""}
            onChange={(event) => {
              const id = Number(event.target.value);
              setSelectedBatchId(id);
              router.replace(`/teacher/students?batchId=${id}`);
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
        <div
          role="status"
          aria-busy="true"
          aria-label={t.common.loading}
          className="space-y-2"
        >
          <span className="sr-only">{t.common.loading}</span>
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
      )}

      {!loadingBatches && batches.length === 0 && !error && (
        <p className="text-sm text-text-muted">
          {t.common.noAssignedBatchesFound}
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
              batchName={
                batches.find((batch) => batch.id === selectedBatchId)?.batchName
              }
              totalCount={students.length}
              students={filteredStudents}
              search={search}
              onSearchChange={setSearch}
              onAddStudent={handleAddStudent}
              onEditStudent={handleEditStudent}
              onDeleteStudent={handleDeleteStudent}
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
