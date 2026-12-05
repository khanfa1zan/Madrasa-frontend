
"use client";

export interface BatchAttendance {
  id: number;
  name: string;
  timing: string;
  presentDays: number;
  totalDays: number;
  leaves: number;
}

interface BatchAttendanceSectionProps {
  month: string;
  batches: BatchAttendance[];
  onMonthChange: (month: string) => void;
  onViewLog: (batchId: number) => void;
}

export default function BatchAttendanceSection({
  month,
  batches,
  onMonthChange,
  onViewLog,
}: BatchAttendanceSectionProps) {
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold">
            Batch Attendance
          </h2>
          <p className="mt-1 text-xs text-text-muted">
            Teacher presence and sessions conducted
          </p>
        </div>

        <input
          type="month"
          value={month}
          onChange={(event) => onMonthChange(event.target.value)}
          className="w-[145px] rounded-lg border border-border bg-surface px-2 py-2 text-xs outline-none focus:border-primary"
        />
      </div>

      {batches.length === 0 ? (
        <div className="rounded-xl bg-surface p-6 text-center text-sm text-text-muted">
          No batch attendance records found.
        </div>
      ) : (
        batches.map((batch) => {
          const percentage =
            batch.totalDays === 0
              ? 0
              : Math.round(
                  (batch.presentDays / batch.totalDays) * 100,
                );

          return (
            <article
              key={batch.id}
              className="rounded-xl border border-border bg-surface p-4 shadow-sm"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-muted text-sm font-bold text-primary">
                  {batch.id}
                </span>

                <div>
                  <h3 className="text-sm font-semibold">
                    {batch.name}
                  </h3>
                  <p className="mt-1 text-[11px] text-text-muted">
                    {batch.timing}
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-lg bg-surface-muted p-3">
                <div className="flex justify-between gap-2 text-xs">
                  <span className="text-text-secondary">
                    Teacher Presence: {batch.presentDays} / {batch.totalDays} Days
                    {batch.leaves > 0 && ` (${batch.leaves} Leaves)`}
                  </span>

                  <span className="font-semibold text-primary">
                    {percentage}%
                  </span>
                </div>

                <div className="mt-2 h-2 overflow-hidden rounded-full bg-border">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>

              <div className="mt-3 text-right">
                <button
                  type="button"
                  onClick={() => onViewLog(batch.id)}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  View My Attendance Log →
                </button>
              </div>
            </article>
          );
        })
      )}
    </section>
  );
}
