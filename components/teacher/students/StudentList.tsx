"use client";

import { useState } from "react";
import { Eye, Pencil, QrCode, Search, Trash2, Users } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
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
}: StudentListProps) {
  const { t } = useLanguage();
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
      {/* Batch Overview */}
      <div className="rounded-xl bg-surface p-4 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-white">
              <Users size={22} />
            </div>

            <div className="min-w-0">
              <h2 className="text-base font-semibold">
                {t.studentsPage.selectedBatch}
              </h2>
              <p className="mt-1 text-xs text-text-muted">
                {students.length} {t.common.students}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="shrink-0 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white transition hover:bg-primary-dark"
          >
            {t.studentsPage.addStudent}
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-lg bg-surface-muted p-3">
            <p className="text-xs text-text-muted">
              {t.studentsPage.studentsFound}
            </p>
            <p className="mt-1 text-lg font-semibold text-primary">
              {students.length}
            </p>
          </div>

          <div className="rounded-lg bg-surface-muted p-3">
            <p className="text-xs text-text-muted">{t.studentsPage.gender}</p>
            <p className="mt-1 text-sm font-semibold">
              {students.filter((student) => student.gender === "BOY").length}{" "}
              {t.common.boys}
              {" · "}
              {
                students.filter((student) => student.gender === "GIRL").length
              }{" "}
              {t.common.girls}
            </p>
          </div>
        </div>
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
        <p className="text-xs text-text-muted">
          {t.studentsPage.showingPrefix} {students.length} {t.common.students}
        </p>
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
            <table className="w-full min-w-[680px] text-start">
              <thead className="bg-surface-muted">
                <tr className="text-xs uppercase tracking-wide text-text-muted">
                  <th className="px-4 py-3 text-center">
                    {t.studentsPage.colIndex}
                  </th>
                  <th className="px-3 py-3">{t.studentsPage.colStudentName}</th>
                  <th className="px-3 py-3">{t.studentsPage.colAddress}</th>
                  <th className="px-3 py-3">{t.studentsPage.colPhone}</th>
                  {isSuperAdmin && (
                    <th className="px-3 py-3 text-center">
                      {t.studentsPage.colQrCode}
                    </th>
                  )}
                  <th className="px-4 py-3 text-center">
                    {t.studentsPage.colAction}
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {students.map((student, index) => (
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
                    <td className="px-4 py-4 text-center text-sm font-semibold text-primary">
                      {String(index + 1).padStart(2, "0")}
                    </td>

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
                          <p className="mt-0.5 text-xs text-text-muted">
                            {t.common.rollShort} {student.rollNumber}
                          </p>
                        </div>
                      </div>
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

                    {isSuperAdmin && (
                      <td
                        className="px-3 py-3 text-center"
                        onClick={(event) => event.stopPropagation()}
                      >
                        {student.qrToken ? (
                          <button
                            type="button"
                            onClick={() => setQrStudent(student)}
                            title={t.studentsPage.viewQrTitle}
                            aria-label={`${t.studentsPage.viewQrTitle}: ${student.fullName}`}
                            className="inline-flex items-center justify-center rounded-lg border border-border bg-white p-1.5 shadow-xs transition hover:border-primary"
                          >
                            <QRCodeSVG
                              value={student.qrToken}
                              size={56}
                              level="M"
                            />
                          </button>
                        ) : (
                          <span className="text-xs text-text-muted">
                            {t.studentsPage.qrUnavailable}
                          </span>
                        )}
                      </td>
                    )}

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

                        {!isSuperAdmin && (
                          <button
                            type="button"
                            onClick={() => setQrStudent(student)}
                            title={t.studentsPage.viewQrTitle}
                            aria-label={`${t.studentsPage.viewQrTitle}: ${student.fullName}`}
                            className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-primary transition hover:bg-primary-light"
                          >
                            <QrCode size={14} />
                          </button>
                        )}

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
