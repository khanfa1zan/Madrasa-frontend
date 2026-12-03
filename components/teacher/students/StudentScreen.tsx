
"use client";

import { useState } from "react";
import StudentList from "@/components/teacher/students/StudentList";
import type { AddStudentData } from "@/components/teacher/students/AddStudentModal";
import StudentSuccessModal from "@/components/teacher/students/StudentSuccessModal";

export interface Student {
  id: number;
  rollNumber: string;
  fullName: string;
  address: string;
  parentWhatsApp: string;
  gender: "BOY" | "GIRL";
}

const sampleStudents: Student[] = [
  {
    id: 1,
    rollNumber: "ST001",
    fullName: "Ahmed Khan",
    address: "Jogeshwari East, Mumbai",
    parentWhatsApp: "+91 98765 43210",
    gender: "BOY",
  },
  {
    id: 2,
    rollNumber: "ST002",
    fullName: "Mohammed Ali",
    address: "Andheri East, Mumbai",
    parentWhatsApp: "+91 98765 43211",
    gender: "BOY",
  },
  {
    id: 3,
    rollNumber: "ST003",
    fullName: "Ayesha Shaikh",
    address: "Goregaon, Mumbai",
    parentWhatsApp: "+91 98765 43212",
    gender: "GIRL",
  },
  {
    id: 4,
    rollNumber: "ST004",
    fullName: "Yusuf Patel",
    address: "Jogeshwari West, Mumbai",
    parentWhatsApp: "+91 98765 43213",
    gender: "BOY",
  },
  {
    id: 5,
    rollNumber: "ST005",
    fullName: "Fatima Ansari",
    address: "Oshiwara, Mumbai",
    parentWhatsApp: "+91 98765 43214",
    gender: "GIRL",
  },
];

export default function StudentScreen() {
  const [students, setStudents] = useState<Student[]>(sampleStudents);
  const [search, setSearch] = useState("");
  const [successStudent, setSuccessStudent] = useState<Student | null>(null);

  function handleEditStudent(updatedStudent: Student) {
  setStudents((previous) =>
    previous.map((student) =>
      student.id === updatedStudent.id ? updatedStudent : student
    )
  );
}
  function handleAddStudent(data: AddStudentData) {
    const nextId =
      Math.max(0, ...students.map((student) => student.id)) + 1;

    const newStudent: Student = {
      id: nextId,
      rollNumber: `ST${String(nextId).padStart(3, "0")}`,
      fullName: data.fullName,
      address: data.address,
      parentWhatsApp: data.parentWhatsApp,
      gender: data.gender,
    };

    setStudents((previous) => [...previous, newStudent]);
    setSearch("");
    setSuccessStudent(newStudent);
  }

  const filteredStudents = students.filter((student) => {
    const query = search.toLowerCase();

    return (
      student.fullName.toLowerCase().includes(query) ||
      student.rollNumber.toLowerCase().includes(query) ||
      student.address.toLowerCase().includes(query)
    );
  });

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">All Students</h1>
        <p className="mt-1 text-sm text-text-muted">
          View and manage students in your assigned batch.
        </p>
      </div>

      <StudentList
        students={filteredStudents}
        search={search}
        onSearchChange={setSearch}
        onAddStudent={handleAddStudent}
        onEditStudent={handleEditStudent}
      />
      {successStudent && (
  <StudentSuccessModal
    student={successStudent}
    onClose={() => setSuccessStudent(null)}
  />
)}
    </section>
  );
}
