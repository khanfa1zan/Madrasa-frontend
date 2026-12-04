"use client";

interface StudentRemovedToastProps {
  studentName: string;
  onUndo: () => void;
  onDismiss: () => void;
}

export default function StudentRemovedToast({
  studentName,
  onUndo,
  onDismiss,
}: StudentRemovedToastProps) {
  return (
    <div className="fixed bottom-20 left-1/2 z-[150] w-[calc(100%-32px)] max-w-md -translate-x-1/2 rounded-xl border border-border bg-surface p-4 shadow-xl">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-green-100 text-green-700">
          ✓
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">Student removed successfully</p>
          <p className="mt-1 text-xs text-text-muted">
            {studentName} was removed from the list.
          </p>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="text-lg text-text-muted"
        >
          ×
        </button>
      </div>

      <div className="mt-3 flex justify-end">
        <button
          type="button"
          onClick={onUndo}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
        >
          Undo
        </button>
      </div>
    </div>
  );
}
