
"use client";

import type { Student } from "@/components/teacher/students/StudentScreen";
import { useState } from "react";
import AddStudentModal, {
    type AddStudentData,
} from "@/components/teacher/students/AddStudentModal";
import EditStudentModal from "@/components/teacher/students/EditStudentModal";

interface StudentListProps {
  students: Student[];
  search: string;
  onSearchChange: (value: string) => void;
  onAddStudent: (data: AddStudentData) => void;
  onEditStudent: (student: Student) => void;
}

export default function StudentList({
  students,
  search,
  onSearchChange,
  onAddStudent,
  onEditStudent,
}: StudentListProps) {  
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  

  function handleAddStudent(data: AddStudentData) {
    onAddStudent(data);
    setIsAddModalOpen(false);
  }
    return (
        <div className="space-y-4">
            {/* Batch Overview */}
            <div className="rounded-xl bg-surface p-4 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-xl text-white">
                            <span>👥</span>
                        </div>

                        <div className="min-w-0">
                            <h2 className="text-base font-semibold">Selected Batch</h2>
                            <p className="mt-1 text-xs text-text-muted">
                                {students.length} Students
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => setIsAddModalOpen(true)}
                        className="shrink-0 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white transition hover:bg-primary-dark"
                    >
                        + Add Student
                    </button>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2">
                    <div className="rounded-lg bg-surface-muted p-3">
                        <p className="text-xs text-text-muted">Students Found</p>
                        <p className="mt-1 text-lg font-semibold text-primary">
                            {students.length}
                        </p>
                    </div>

                    <div className="rounded-lg bg-surface-muted p-3">
                        <p className="text-xs text-text-muted">Gender</p>
                        <p className="mt-1 text-sm font-semibold">
                            {students.filter((student) => student.gender === "BOY").length} Boys
                            {" · "}
                            {students.filter((student) => student.gender === "GIRL").length} Girls
                        </p>
                    </div>
                </div>
            </div>

            {/* Search */}
            <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted">
                    ⌕
                </span>

                <input
                    type="search"
                    value={search}
                    onChange={(event) => onSearchChange(event.target.value)}
                    placeholder="Search by name, roll no, or address..."
                    className="w-full rounded-lg border border-border bg-surface py-3 pl-10 pr-4 text-sm outline-none transition focus:border-primary"
                />
            </div>

            <div className="flex items-center justify-between px-1">
                <p className="text-xs text-text-muted">
                    Showing {students.length} students
                </p>
                <p className="text-xs text-text-muted">
                    Scroll horizontally to view all columns
                </p>
            </div>

            {/* Student Table */}
            <div className="overflow-hidden rounded-xl bg-surface shadow-sm">
                {students.length === 0 ? (
                    <div className="px-4 py-12 text-center">
                        <p className="text-sm font-medium">No students found</p>
                        <p className="mt-1 text-xs text-text-muted">
                            Try searching with another name or roll number.
                        </p>
                    </div>
                ) : (
                    <div className="w-full overflow-x-auto">
                        <table className="w-full min-w-[680px] text-left">
                            <thead className="bg-surface-muted">
                                <tr className="text-xs uppercase tracking-wide text-text-muted">
                                    <th className="px-4 py-3 text-center">#</th>
                                    <th className="px-3 py-3">Student Name</th>
                                    <th className="px-3 py-3">Address</th>
                                    <th className="px-3 py-3">Phone</th>
                                    <th className="px-4 py-3 text-center">Action</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-border">
                                {students.map((student, index) => {
                                    const initials = student.fullName
                                        .split(" ")
                                        .map((part) => part[0])
                                        .join("")
                                        .slice(0, 2)
                                        .toUpperCase();

                                    return (
                                        <tr
                                            key={student.id}
                                            className="transition hover:bg-surface-muted/60"
                                        >
                                            <td className="px-4 py-4 text-center text-sm font-semibold text-primary">
                                                {String(index + 1).padStart(2, "0")}
                                            </td>

                                            <td className="px-3 py-4">
                                                <div className="flex items-center gap-2">
                                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-light text-xs font-bold text-primary">
                                                        {initials}
                                                    </div>

                                                    <div>
                                                        <p className="text-sm font-semibold">
                                                            {student.fullName}
                                                        </p>
                                                        <p className="mt-1 text-xs text-text-muted">
                                                            Roll #{student.rollNumber}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="px-3 py-4 text-sm text-text-secondary">
                                                {student.address}
                                            </td>

                                            <td className="px-3 py-4 text-sm whitespace-nowrap">
                                                {student.parentWhatsApp}
                                            </td>

                                            <td className="px-4 py-4">
                                                <div className="flex items-center justify-center gap-2">
                                                 <button
  type="button"
  onClick={() => setEditingStudent(student)}
  title="Edit student"
  className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-light text-primary"
>
  ✎
</button>

                                                    <button
                                                        type="button"
                                                        disabled
                                                        title="Delete student — pending"
                                                        className="flex h-8 w-8 items-center justify-center rounded-full bg-red-100 text-red-600 opacity-60"
                                                    >
                                                        ×
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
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
  onSave={(updatedStudent) => {
    onEditStudent(updatedStudent);
    setEditingStudent(null);
  }}
/>
        </div>
    );
}
