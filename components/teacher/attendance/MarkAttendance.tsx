"use client";

import { useEffect, useState } from "react";

type AttendanceStatus = "PRESENT" | "ABSENT" | null;
type Gender = "BOY" | "GIRL";

interface Student {
  id: number;
  rollNo: string;
  name: string;
  gender: Gender;
  status: AttendanceStatus;
  uniformIssues: string[];
}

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

const uniformOptions: Record<Gender, string[]> = {
  BOY: ["KURTA", "PJAMA", "IMAMA", "ID_CARD"],
  GIRL: ["SCARF", "SHALWAR", "KAMIZ", "ID_CARD"],
};

export default function MarkAttendance() {
  const [students, setStudents] = useState(initialStudents);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [selectedIssues, setSelectedIssues] = useState<string[]>([]);

  const [formattedDate, setFormattedDate] = useState("");
  const [formattedDay, setFormattedDay] = useState("");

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

  function updateStatus(id: number, status: AttendanceStatus) {
    setStudents((current) =>
      current.map((student) =>
        student.id === id ? { ...student, status } : student,
      ),
    );
  }

  function openUniformPopup(student: Student) {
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

  function saveUniformIssues() {
    if (!selectedStudent) return;

    setStudents((current) =>
      current.map((student) =>
        student.id === selectedStudent.id
          ? { ...student, uniformIssues: selectedIssues }
          : student,
      ),
    );

    setSelectedStudent(null);
  }

  const filteredStudents = students.filter((student) => {
    const matchesSearch =
      student.name.toLowerCase().includes(search.toLowerCase()) ||
      student.rollNo.includes(search);

    const matchesFilter =
      filter === "ALL" ||
      (filter === "PRESENT" && student.status === "PRESENT") ||
      (filter === "ABSENT" && student.status === "ABSENT") ||
      (filter === "UNIFORM" && student.uniformIssues.length > 0);

    return matchesSearch && matchesFilter;
  });

  return (
    <section className="space-y-4">
      <div className="inline-flex items-center gap-3 rounded-2xl border border-border bg-surface px-4 py-3">
        <span className="flex size-10 items-center justify-center rounded-xl bg-primary-light text-primary">
          ♟
        </span>
        <div>
          <p className="text-sm font-bold">Batch 1</p>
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

      <div className="flex gap-2">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search student name or roll number..."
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
              <th className="px-3 py-5">Roll No.</th>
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
                <td className="px-3 py-4 text-xs text-text-secondary">
                  {student.rollNo}
                </td>

                <td className="px-3 py-4">
                  <p className="text-sm font-bold">{student.name}</p>
                  {student.uniformIssues.length > 0 && (
                    <p className="mt-1 text-[10px] font-semibold text-amber-700">
                      Missing: {student.uniformIssues.join(", ")}
                    </p>
                  )}
                </td>

                <td className="px-2 py-4 text-center">
                  <button
                    onClick={() => updateStatus(student.id, "PRESENT")}
                    aria-label={`Mark ${student.name} present`}
                    className={`size-9 rounded-xl border-2 text-lg font-bold ${
                      student.status === "PRESENT"
                        ? "border-primary bg-primary text-white"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    {student.status === "PRESENT" ? "✓" : ""}
                  </button>
                </td>

                <td className="px-2 py-4 text-center">
                  <button
                    onClick={() => updateStatus(student.id, "ABSENT")}
                    aria-label={`Mark ${student.name} absent`}
                    className={`size-9 rounded-xl border-2 text-lg font-bold ${
                      student.status === "ABSENT"
                        ? "border-rose-600 bg-rose-600 text-white"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    {student.status === "ABSENT" ? "×" : ""}
                  </button>
                </td>

                <td className="px-2 py-4 text-center">
                  <button
                    onClick={() => openUniformPopup(student)}
                    aria-label={`Select uniform issues for ${student.name}`}
                    className={`size-9 rounded-xl border-2 text-lg ${
                      student.uniformIssues.length > 0
                        ? "border-amber-500 bg-amber-500 text-white"
                        : "border-slate-200 bg-white"
                    }`}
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

      <button
        disabled
        className="w-full rounded-2xl bg-primary px-4 py-5 text-base font-bold text-white opacity-90"
      >
        ✓ Submit Batch Attendance
      </button>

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
                onClick={() => setSelectedStudent(null)}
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
  );
}
