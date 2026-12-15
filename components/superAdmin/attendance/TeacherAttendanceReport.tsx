"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api/api-client";
import { LoadingReveal, TableSkeleton } from "@/components/ui/Skeleton";

interface DailyAttendance {
  attendanceDate: string;
  status: "PRESENT" | "ABSENT" | "H";
}

interface TeacherAttendance {
  teacherId: number;
  teacherName: string;
  batchId: number;
  batchName: string;
  attendance: DailyAttendance[];
}

function getCurrentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export default function TeacherAttendanceReport({
  batchId,
}: {
  batchId: number;
}) {
  const [month, setMonth] = useState(getCurrentMonth());
  const [teachers, setTeachers] = useState<TeacherAttendance[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadAttendance = async () => {
      setLoading(true);
      setError("");

      try {
        const [year, selectedMonth] = month.split("-");

        const response = await apiRequest<TeacherAttendance[]>(
          `/api/teacher-attendance/admin/batch/${batchId}/monthly?year=${year}&month=${Number(selectedMonth)}`,
        );

        setTeachers(response);
      } catch (err) {
        setTeachers([]);
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load teacher attendance.",
        );
      } finally {
        setLoading(false);
      }
    };

    if (batchId) {
      loadAttendance();
    }
  }, [batchId, month]);

  return (
    <section className="fix space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold">Teacher Attendance</h2>
          <p className="mt-1 text-xs text-text-muted">
            Batch-wise teacher attendance report
          </p>
        </div>

        <input
          type="month"
          value={month}
          onChange={(event) => setMonth(event.target.value)}
          className="w-[145px] rounded-lg border border-border bg-surface px-2 py-2 text-xs outline-none focus:border-primary"
        />
      </div>

      {loading ? (
        <TableSkeleton
          rows={3}
          columns={6}
          hasSearch={false}
          label="Loading teacher attendance..."
        />
      ) : error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          {error}
        </p>
      ) : teachers.length === 0 ? (
        <p className="rounded-xl border border-border bg-surface p-6 text-center text-sm text-text-muted">
          No teachers assigned to this batch.
        </p>
      ) : (
        <LoadingReveal className="space-y-4">
          {teachers.map((teacher) => {
          const present = teacher.attendance.filter(
            (item) => item.status === "PRESENT",
          ).length;

          const absent = teacher.attendance.filter(
            (item) => item.status === "ABSENT",
          ).length;

          return (
            <article
              key={teacher.teacherId}
              className="overflow-hidden rounded-xl border border-border bg-surface p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold">
                    {teacher.teacherName} Hazrat
                  </h3>
                  <p className="mt-1 text-xs text-text-muted">
                    {teacher.batchName}
                  </p>
                </div>

                <div className="flex gap-3 text-xs">
                  <span className="font-semibold text-green-700">
                    P: {present}
                  </span>
                  <span className="font-semibold text-red-600">
                    A: {absent}
                  </span>
                </div>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-max border-collapse text-center">
                  <thead>
                    <tr>
                      <th className="sticky left-0 z-10 border-b border-border bg-surface px-3 py-3 text-left text-xs">
                        Date
                      </th>

                      {teacher.attendance.map((item) => {
                        const date = new Date(
                          `${item.attendanceDate}T00:00:00`,
                        );

                        return (
                          <th
                            key={item.attendanceDate}
                            className="min-w-[55px] border-b border-border px-2 py-3"
                          >
                            <div className="text-xs">{date.getDate()}</div>
                            <div className="mt-1 text-[10px] font-normal text-text-muted">
                              {date.toLocaleDateString("en-IN", {
                                weekday: "short",
                              })}
                            </div>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>

                  <tbody>
                    <tr>
                      <td className="sticky left-0 z-10 border-b border-border bg-surface px-3 py-4 text-left text-xs font-semibold">
                        {teacher.teacherName}
                      </td>

                      {teacher.attendance.map((item) => (
                        <td
                          key={item.attendanceDate}
                          className="border-b border-border px-2 py-4"
                        >
                          <span
                            className={`inline-flex min-w-[32px] justify-center rounded-md px-2 py-1 text-[10px] font-bold ${
                              item.status === "PRESENT"
                                ? "bg-green-100 text-green-700"
                                : item.status === "ABSENT"
                                  ? "bg-red-100 text-red-700"
                                  : "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {item.status === "PRESENT"
                              ? "P"
                              : item.status === "ABSENT"
                                ? "A"
                                : "H"}
                          </span>
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </article>
          );
        })}
        </LoadingReveal>
      )}
    </section>
  );
}
