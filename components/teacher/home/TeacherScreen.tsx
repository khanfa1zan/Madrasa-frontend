
import Link from "next/link";

const batches = [
  { id: 1, name: "Batch 1", time: "9:00 – 10:30 AM", students: 28 },
  { id: 2, name: "Batch 2", time: "10:30 – 12:00 PM", students: 32 },
  { id: 3, name: "Batch 3", time: "12:00 – 1:30 PM", students: 26 },
  { id: 4, name: "Batch 4", time: "2:30 – 4:00 PM", students: 30 },
];

export default function TeacherScreen() {
  return (
    <section className="space-y-3">
      <div className="rounded-lg border border-border bg-surface-muted px-3 py-3">
        <h2 className="text-lg font-bold text-primary">
          Assalam o Alaikum, Teacher
        </h2>

        <p className="mt-1 text-sm text-text-secondary">
          {batches.length} Assigned Batches
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {batches.map((batch) => (
          <Link
            key={batch.id}
            href={`/teacher/attendance?batchId=${batch.id}`}
            className="flex flex-col justify-between rounded-lg border border-border bg-surface p-3 shadow-sm transition hover:shadow-md"
          >
            <div>
              <h3 className="text-base font-bold">{batch.name}</h3>
              <p className="mt-1 text-xs font-semibold">{batch.time}</p>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-border pt-2">
              <span className="text-xs text-text-secondary">
                {batch.students} Students
              </span>
              <span className="text-xs font-bold text-primary">
                Open →
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
