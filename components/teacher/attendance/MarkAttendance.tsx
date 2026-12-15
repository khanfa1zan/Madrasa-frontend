"use client";

<<<<<<< HEAD
import { useEffect, useState } from "react";
=======
import { useCallback, useEffect, useState } from "react";
import { apiRequest, ApiError } from "@/lib/api/api-client";
import LoadingButton from "@/components/ui/LoadingButton";
import {
  CardSkeleton,
  LoadingReveal,
  TableSkeleton,
} from "@/components/ui/Skeleton";
import { useToast } from "@/providers/ToastProvider";
>>>>>>> 38ee722ca88103b5b5766d6fa69cb5c6e5bb21e1

type AttendanceStatus = "PRESENT" | "ABSENT" | null;
type Gender = "BOY" | "GIRL";

interface StudentResponse {
  id: number;
  fullName: string;
  gender: Gender;
  isActive: boolean;
}

interface AttendanceResponse {
  id: number;
  studentId: number;
  studentName: string;
  gender: Gender;
  batchId: number;
  attendanceDate: string;
  status: "PRESENT" | "ABSENT";
  uniformIssues: string[];
  markedVia: string;
  markedAt: string;
}

interface Student {
  id: number;
  name: string;
  gender: Gender;
  status: AttendanceStatus;
  uniformIssues: string[];
  alreadyMarked: boolean;
}

<<<<<<< HEAD
const initialStudents: Student[] = [
  {
    id: 1,
    rollNo: "01",
    name: "Ayan Khan",
    gender: "BOY",
    status: "PRESENT",
    uniformIssues: [],
  },
  {
    id: 2,
    rollNo: "02",
    name: "Zaid Ahmed",
    gender: "BOY",
    status: "ABSENT",
    uniformIssues: [],
  },
  {
    id: 3,
    rollNo: "03",
    name: "Rayan Siddiqui",
    gender: "BOY",
    status: "PRESENT",
    uniformIssues: ["IMAMA"],
  },
  {
    id: 4,
    rollNo: "04",
    name: "Ibrahim Shaikh",
    gender: "BOY",
    status: "PRESENT",
    uniformIssues: [],
  },
  {
    id: 5,
    rollNo: "05",
    name: "Faizan Khan",
    gender: "BOY",
    status: "ABSENT",
    uniformIssues: [],
  },
  {
    id: 6,
    rollNo: "06",
    name: "Taha Hussain",
    gender: "BOY",
    status: "PRESENT",
    uniformIssues: ["ID_CARD"],
  },
  {
    id: 7,
    rollNo: "07",
    name: "Usman Ali",
    gender: "BOY",
    status: "PRESENT",
    uniformIssues: [],
  },
];
=======
interface MarkAttendanceProps {
  batchId: number;
}
>>>>>>> 38ee722ca88103b5b5766d6fa69cb5c6e5bb21e1

const uniformOptions: Record<Gender, string[]> = {
  BOY: ["KURTA", "PJAMA", "IMAMA", "ID_CARD"],
  GIRL: ["SCARF", "SHALWAR", "KAMIZ", "ID_CARD"],
};

function getLocalDate() {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function isSunday(date: string): boolean {
  return new Date(`${date}T00:00:00`).getDay() === 0;
}

export default function MarkAttendance({ batchId }: MarkAttendanceProps) {
  const { showToast } = useToast();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");

  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [selectedIssues, setSelectedIssues] = useState<string[]>([]);
  const [formattedDate, setFormattedDate] = useState("");
  const [formattedDay, setFormattedDay] = useState("");

<<<<<<< HEAD
  useEffect(() => {
    const today = new Date();

    setFormattedDate(
      today.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
    );

    setFormattedDay(
      today.toLocaleDateString("en-US", {
        weekday: "long",
      }),
    );
  }, []);
=======
  const [formattedDate, setFormattedDate] = useState("");
  const [formattedDay, setFormattedDay] = useState("");

  const today = getLocalDate();
  const holiday = isSunday(today);

  const loadAttendance = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      setSuccess("");

      const today = getLocalDate();

      const [studentData, attendanceData] = await Promise.all([
        apiRequest<StudentResponse[]>(`/api/students/batch/${batchId}`),
        apiRequest<AttendanceResponse[]>(
          `/api/attendance?batchId=${batchId}&date=${today}`,
        ),
      ]);

      const attendanceMap = new Map(
        attendanceData.map((record) => [record.studentId, record]),
      );

      const mappedStudents: Student[] = studentData
        .filter((student) => student.isActive)
        .map((student) => {
          const attendance = attendanceMap.get(student.id);

          return {
            id: student.id,
            name: student.fullName,
            gender: student.gender,
            status: attendance?.status ?? null,
            uniformIssues: attendance?.uniformIssues ?? [],
            alreadyMarked: Boolean(attendance),
          };
        });

      setStudents(mappedStudents);

      const date = new Date();

      setFormattedDate(
        date.toLocaleDateString("en-GB", {
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
      );

      setFormattedDay(
        date.toLocaleDateString("en-US", {
          weekday: "long",
        }),
      );
    } catch {
      setError("Unable to load students and attendance.");
    } finally {
      setLoading(false);
    }
  }, [batchId]);

  useEffect(() => {
    loadAttendance();
  }, [loadAttendance]);
>>>>>>> 38ee722ca88103b5b5766d6fa69cb5c6e5bb21e1

  function updateStatus(id: number, status: AttendanceStatus) {
    if (holiday) return;

    setStudents((current) =>
      current.map((student) =>
<<<<<<< HEAD
        student.id === id ? { ...student, status } : student,
=======
        student.id === id && !student.alreadyMarked
          ? {
              ...student,
              status,
              uniformIssues: status === "ABSENT" ? [] : student.uniformIssues,
            }
          : student,
>>>>>>> 38ee722ca88103b5b5766d6fa69cb5c6e5bb21e1
      ),
    );
  }

  // Uniform issue can now be selected directly.
  function openUniformPopup(student: Student) {
    if (student.alreadyMarked || holiday) return;

    setSelectedStudent(student);
    setSelectedIssues(student.uniformIssues);
  }

  function toggleUniformItem(item: string) {
    setSelectedIssues((current) =>
      current.includes(item)
        ? current.filter((issue) => issue !== item)
        : [...current, item],
    );
  }

  // Saving uniform issues automatically marks the student PRESENT.
  function saveUniformIssues() {
    if (!selectedStudent) return;

    setStudents((current) =>
      current.map((student) =>
<<<<<<< HEAD
        student.id === selectedStudent.id
          ? { ...student, uniformIssues: selectedIssues }
=======
        student.id === selectedStudent.id && !student.alreadyMarked
          ? {
              ...student,
              status: "PRESENT",
              uniformIssues: selectedIssues,
            }
>>>>>>> 38ee722ca88103b5b5766d6fa69cb5c6e5bb21e1
          : student,
      ),
    );

    setSelectedStudent(null);
    setSelectedIssues([]);
  }

  async function submitAttendance() {
    if (holiday) {
      setError("Sunday is a holiday. Attendance cannot be submitted.");
      return;
    }

    const pendingStudents = students.filter(
      (student) => !student.alreadyMarked,
    );

    if (pendingStudents.length === 0) {
      setError("Today's attendance has already been submitted.");
      return;
    }

    const unmarkedStudents = pendingStudents.filter(
      (student) => student.status === null,
    );

    if (unmarkedStudents.length > 0) {
      setError(
        `Please mark attendance for all students. ${unmarkedStudents.length} remaining.`,
      );
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      setSuccess("");

      const response = await apiRequest<AttendanceResponse[]>(
        "/api/attendance",
        {
          method: "POST",
          body: JSON.stringify({
            batchId,
            attendanceDate: getLocalDate(),
            students: pendingStudents.map((student) => ({
              studentId: student.id,
              status: student.status,
              uniformIssues:
                student.status === "PRESENT" ? student.uniformIssues : [],
            })),
          }),
        },
      );

      const savedAttendance = new Map(
        response.map((record) => [record.studentId, record]),
      );

      setStudents((current) =>
        current.map((student) => {
          const saved = savedAttendance.get(student.id);

          if (!saved) return student;

          return {
            ...student,
            status: saved.status,
            uniformIssues: saved.uniformIssues ?? [],
            alreadyMarked: true,
          };
        }),
      );

      setSuccess("Attendance submitted successfully.");
      showToast({
        variant: "success",
        title: "Attendance submitted",
        description: `Recorded attendance for ${pendingStudents.length} student(s).`,
      });
    } catch (err) {
      let message = "Unable to submit attendance. Please try again.";
      if (err instanceof ApiError) {
        const data = err.data as { message?: string } | null;
        message = data?.message ?? "Unable to submit attendance.";
      }
      setError(message);
      showToast({
        variant: "error",
        title: "Attendance submission failed",
        description: message,
      });
    } finally {
      setSubmitting(false);
    }
  }

  const filteredStudents = students.filter((student) => {
    const matchesSearch = student.name
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesFilter =
      filter === "ALL" ||
      (filter === "PRESENT" && student.status === "PRESENT") ||
      (filter === "ABSENT" && student.status === "ABSENT") ||
      (filter === "UNIFORM" && student.uniformIssues.length > 0);

    return matchesSearch && matchesFilter;
  });

  const pendingCount = students.filter(
    (student) => !student.alreadyMarked,
  ).length;

  const canSubmit =
    pendingCount > 0 &&
    students
      .filter((student) => !student.alreadyMarked)
      .every((student) => student.status !== null);

  if (loading) {
    return (
      <div className="space-y-4">
        <CardSkeleton lines={2} />
        <TableSkeleton
          rows={5}
          columns={4}
          label="Loading students and attendance..."
        />
      </div>
    );
  }

  if (error && students.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-6 text-center">
        <p className="text-sm text-red-600">{error}</p>
        <button
          onClick={loadAttendance}
          className="mt-4 rounded-xl bg-primary px-5 py-2 text-sm font-semibold text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <LoadingReveal>
      <section className="space-y-4">
      <div className="inline-flex items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-3">
        <span className="flex size-10 items-center justify-center rounded-xl bg-primary-light text-primary">
          ♟
        </span>

        <div>
          <p className="text-sm font-bold">Batch {batchId}</p>
          <p className="text-xs text-text-secondary">
            Total Students: {students.length}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-4 rounded-2xl bg-surface p-5 shadow-sm">
        <div className="flex size-14 items-center justify-center rounded-xl bg-primary-light text-2xl text-primary">
          ▣
        </div>

        <div>
          <p className="text-xs font-bold text-text-muted">
            TODAY&apos;S DATE & DAY
          </p>
          <h2 className="mt-1 text-lg font-bold">{formattedDate}</h2>
          <p className="text-sm text-primary">{formattedDay}</p>
        </div>
      </div>

      {holiday && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-medium text-amber-800">
          Sunday is a holiday. Student attendance cannot be marked today.
        </div>
      )}

      {error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</p>
      )}

      {success && (
        <p className="rounded-xl bg-green-50 p-3 text-sm text-green-700">
          {success}
        </p>
      )}

      <div className="flex gap-2">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search student name..."
          className="min-w-0 flex-1 rounded-xl border border-border bg-surface px-3 py-3 text-sm outline-none focus:border-primary"
        />

        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          className="w-28 rounded-xl border border-border bg-surface px-2 text-sm outline-none focus:border-primary"
        >
          <option value="ALL">All</option>
          <option value="PRESENT">Present</option>
          <option value="ABSENT">Absent</option>
          <option value="UNIFORM">Uniform Issue</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
        <table className="w-full min-w-[560px] text-left">
          <thead className="bg-[#F0FAF5]">
            <tr className="text-xs font-bold">
              <th className="px-3 py-5">Name</th>
              <th className="px-2 py-5 text-center text-primary">Present</th>
              <th className="px-2 py-5 text-center text-rose-600">Absent</th>
              <th className="px-2 py-5 text-center text-amber-700">
                Uniform Issue
              </th>
            </tr>
          </thead>

          <tbody>
            {filteredStudents.map((student) => (
              <tr key={student.id} className="border-t border-border">
                <td className="px-3 py-4">
                  <p className="text-sm font-bold">{student.name}</p>

                  {student.uniformIssues.length > 0 && (
                    <p className="mt-1 text-[10px] font-semibold text-amber-700">
                      Missing: {student.uniformIssues.join(", ")}
                    </p>
                  )}

                  {student.alreadyMarked && (
                    <p className="mt-1 text-[10px] font-semibold text-text-muted">
                      Already submitted
                    </p>
                  )}
                </td>

                <td className="px-2 py-4 text-center">
                  <button
                    disabled={holiday || student.alreadyMarked}
                    onClick={() => updateStatus(student.id, "PRESENT")}
                    aria-label={`Mark ${student.name} present`}
                    className={`size-9 rounded-xl border-2 text-lg font-bold ${
                      student.status === "PRESENT"
                        ? "border-primary bg-primary text-white"
                        : "border-slate-200 bg-white"
                    } disabled:cursor-not-allowed disabled:opacity-70`}
                  >
                    {student.status === "PRESENT" ? "✓" : ""}
                  </button>
                </td>

                <td className="px-2 py-4 text-center">
                  <button
                    disabled={holiday || student.alreadyMarked}
                    onClick={() => updateStatus(student.id, "ABSENT")}
                    aria-label={`Mark ${student.name} absent`}
                    className={`size-9 rounded-xl border-2 text-lg font-bold ${
                      student.status === "ABSENT"
                        ? "border-rose-600 bg-rose-600 text-white"
                        : "border-slate-200 bg-white"
                    } disabled:cursor-not-allowed disabled:opacity-70`}
                  >
                    {student.status === "ABSENT" ? "×" : ""}
                  </button>
                </td>

                <td className="px-2 py-4 text-center">
                  <button
                    disabled={holiday || student.alreadyMarked}
                    onClick={() => openUniformPopup(student)}
                    aria-label={`Select uniform issues for ${student.name}`}
                    className={`size-9 rounded-xl border-2 text-lg ${
                      student.uniformIssues.length > 0
                        ? "border-amber-500 bg-amber-500 text-white"
                        : "border-slate-200 bg-white"
                    } disabled:cursor-not-allowed disabled:opacity-50`}
                  >
                    {student.uniformIssues.length > 0 ? "✓" : "+"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {filteredStudents.length === 0 && (
          <p className="p-6 text-center text-sm text-text-muted">
            No students found.
          </p>
        )}
      </div>

      <LoadingButton
        type="button"
        onClick={submitAttendance}
        isLoading={submitting}
        loadingText="Submitting..."
        disabled={holiday || !canSubmit}
        className="w-full rounded-2xl bg-primary px-4 py-5 text-base font-bold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {holiday
          ? "Sunday Holiday — Attendance Unavailable"
          : pendingCount === 0
            ? "✓ Attendance Already Submitted"
            : "✓ Submit Batch Attendance"}
      </LoadingButton>

      {selectedStudent && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-surface p-5 shadow-xl">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold">Uniform Issues</h2>
                <p className="mt-1 text-sm text-text-secondary">
                  {selectedStudent.name}
                </p>
              </div>

              <button
                onClick={() => setSelectedStudent(null)}
                className="text-xl text-text-muted"
                aria-label="Close popup"
              >
                ×
              </button>
            </div>

            <p className="mb-3 mt-5 text-sm font-semibold">
              Select missing uniform items
            </p>

            <div className="space-y-3">
              {uniformOptions[selectedStudent.gender].map((item) => (
                <label
                  key={item}
                  className="flex cursor-pointer items-center gap-3 rounded-xl border border-border p-3"
                >
                  <input
                    type="checkbox"
                    checked={selectedIssues.includes(item)}
                    onChange={() => toggleUniformItem(item)}
                    className="size-4 accent-[#0F5A3E]"
                  />

                  <span className="text-sm font-medium">
                    {item.replace("_", " ")}
                  </span>
                </label>
              ))}
            </div>

            <div className="mt-6 flex gap-3">
              <button
                onClick={() => {
                  setSelectedStudent(null);
                  setSelectedIssues([]);
                }}
                className="flex-1 rounded-xl border border-border py-3 text-sm font-semibold"
              >
                Cancel
              </button>

              <button
                onClick={saveUniformIssues}
                className="flex-1 rounded-xl bg-primary py-3 text-sm font-semibold text-white"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
    </LoadingReveal>
  );
}
