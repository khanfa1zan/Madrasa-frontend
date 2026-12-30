"use client";

import { useState } from "react";
import { Eye, Pencil, QrCode, Search, Trash2, Users } from "lucide-react";
import type { Student } from "@/components/teacher/students/StudentScreen";
import StudentDetailsModal from "@/components/superAdmin/students/StudentDetailsModal";
import DeleteStudentModal from "@/components/teacher/students/DeleteStudentModal";
import AddStudentModal, {
  type AddStudentData,
} from "@/components/teacher/students/AddStudentModal";
import EditStudentModal from "@/components/teacher/students/EditStudentModal";
import StudentPhotoAvatar from "@/components/teacher/students/StudentPhotoAvatar";
import StudentQRModal from "@/components/teacher/students/StudentQRModal";
import { useLanguage } from "@/providers/LanguageProvider";

interface StudentListProps {
  students: Student[];
  search: string;
  onSearchChange: (value: string) => void;
  onAddStudent: (
    data: AddStudentData,
    onProgress?: (statusText: string) => void,
  ) => Promise<void>;
  onEditStudent: (student: Student) => Promise<void>;
  onDeleteStudent: (studentId: number) => Promise<void>;
  displayMode?: "teacher" | "superAdmin";
  batchName?: string;
  totalCount?: number;
}

export default function StudentList({
  students,
  search,
  onSearchChange,
  onAddStudent,
  onEditStudent,
  onDeleteStudent,
  displayMode = "teacher",
  batchName,
  totalCount,
}: StudentListProps) {
  const { t } = useLanguage();
  const resolvedTotalCount = totalCount ?? students.length;
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [qrStudent, setQrStudent] = useState<Student | null>(null);
  const [detailsStudent, setDetailsStudent] = useState<Student | null>(null);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [deletingStudent, setDeletingStudent] = useState<Student | null>(null);
  const [deleting, setDeleting] = useState(false);

  const isSuperAdmin = displayMode === "superAdmin";

  async function handleAddStudent(
    data: AddStudentData,
    onProgress?: (statusText: string) => void,
  ) {
    await onAddStudent(data, onProgress);
    setIsAddModalOpen(false);
  }

  async function handleDeleteStudent(studentId: number) {
    try {
      setDeleting(true);
      await onDeleteStudent(studentId);
      setDeletingStudent(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Compact total count + Add Student toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2 shadow-2xs">
          <Users size={16} className="shrink-0 text-primary" />
          <span className="text-xs font-medium text-text-muted">
            {t.studentsPage.studentsFound}:
          </span>
          <span className="text-sm font-bold tabular-nums text-primary">
            {resolvedTotalCount}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsAddModalOpen(true)}
          className="shrink-0 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-primary-dark"
        >
          {t.studentsPage.addStudent}
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search
          size={16}
          className="pointer-events-none absolute start-3.5 top-1/2 -translate-y-1/2 text-text-muted"
        />

        <input
          type="search"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder={t.studentsPage.searchPlaceholder}
          className="w-full rounded-lg border border-border bg-surface py-3 pe-4 ps-10 text-sm outline-none transition focus:border-primary"
        />
      </div>

      <div className="flex items-center justify-between px-1">
        {/* <p className="text-xs text-text-muted">
          {t.studentsPage.showingPrefix} {students.length} {t.common.students}
        </p> */}
        <p className="text-xs text-text-muted">{t.studentsPage.scrollHint}</p>
      </div>

      {/* Student Table */}
      <div className="overflow-hidden rounded-xl bg-surface shadow-sm">
        {students.length === 0 ? (
          <div className="px-4 py-12 text-center">
            <p className="text-sm font-medium">
              {t.studentsPage.noStudentsFound}
            </p>
            <p className="mt-1 text-xs text-text-muted">
              {t.studentsPage.noStudentsHint}
            </p>
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-[780px] text-start">
              <thead className="bg-surface-muted">
                <tr className="text-xs uppercase tracking-wide text-text-muted">
                  <th className="px-3 py-3">{t.studentsPage.colStudentName}</th>
                  <th className="px-3 py-3">{t.studentsPage.colFormNo}</th>
                  <th className="px-3 py-3">{t.studentsPage.colAddress}</th>
                  <th className="px-3 py-3">{t.studentsPage.colPhone}</th>
                  <th className="px-4 py-3 text-center">
                    {t.studentsPage.colAction}
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {students.map((student) => (
                  <tr
                    key={student.id}
                    onClick={
                      isSuperAdmin
                        ? () => setDetailsStudent(student)
                        : undefined
                    }
                    className={`transition hover:bg-surface-muted/60 ${
                      isSuperAdmin ? "cursor-pointer" : ""
                    }`}
                  >
                    <td className="px-3 py-4">
                      <div className="flex items-center gap-2.5">
                        <StudentPhotoAvatar
                          studentId={student.id}
                          fullName={student.fullName}
                          size="sm"
                          className="border border-border"
                        />

                        <div>
                          {isSuperAdmin ? (
                            <button
                              type="button"
                              onClick={(event) => {
                                event.stopPropagation();
                                setDetailsStudent(student);
                              }}
                              title={t.studentsPage.clickRowHint}
                              className="text-start text-sm font-semibold text-text-primary transition hover:text-primary"
                            >
                              {student.fullName}
                            </button>
                          ) : (
                            <p className="text-sm font-semibold text-text-primary">
                              {student.fullName}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-4">
                      <span className="rounded-md bg-surface-muted px-2.5 py-1 text-xs font-semibold text-text-primary">
                        {student.formNumber}
                      </span>
                    </td>

                    <td className="px-3 py-4 text-sm text-text-secondary">
                      {student.address}
                    </td>

                    <td
                      dir="ltr"
                      className="px-3 py-4 text-start text-sm whitespace-nowrap"
                    >
                      {student.parentWhatsApp}
                    </td>

                    <td
                      className="px-4 py-4"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => setDetailsStudent(student)}
                          title={t.studentsPage.viewDetailsTitle}
                          aria-label={`${t.studentsPage.viewDetailsTitle}: ${student.fullName}`}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 text-blue-600 transition hover:bg-blue-100"
                        >
                          <Eye size={14} />
                        </button>

                        <button
                          type="button"
                          onClick={() => setQrStudent(student)}
                          title={t.studentsPage.viewQrTitle}
                          aria-label={`${t.studentsPage.viewQrTitle}: ${student.fullName}`}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-primary transition hover:bg-primary-light"
                        >
                          <QrCode size={14} />
                        </button>

                        <button
                          type="button"
                          onClick={() => setEditingStudent(student)}
                          title={t.studentsPage.editStudentTitle}
                          aria-label={`${t.studentsPage.editStudentTitle}: ${student.fullName}`}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-light text-primary transition hover:opacity-85"
                        >
                          <Pencil size={14} />
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeletingStudent(student)}
                          title={t.studentsPage.deleteStudentTitle}
                          aria-label={`${t.studentsPage.deleteStudentTitle}: ${student.fullName}`}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-red-100 text-red-600 transition hover:bg-red-200"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AddStudentModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleAddStudent}
      />

      <EditStudentModal
        student={editingStudent}
        onClose={() => setEditingStudent(null)}
        onSave={async (updatedStudent) => {
          await onEditStudent(updatedStudent);
          setEditingStudent(null);
        }}
      />

      {qrStudent && (
        <StudentQRModal
          qrToken={qrStudent.qrToken}
          studentName={qrStudent.fullName}
          onClose={() => setQrStudent(null)}
        />
      )}

      {detailsStudent && (
        <StudentDetailsModal
          student={detailsStudent}
          batchName={batchName}
          onClose={() => setDetailsStudent(null)}
        />
      )}

      <DeleteStudentModal
        student={deletingStudent}
        onClose={() => {
          if (!deleting) setDeletingStudent(null);
        }}
        onConfirm={handleDeleteStudent}
      />
    </div>
  );
}
