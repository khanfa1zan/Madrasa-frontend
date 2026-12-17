"use client";

interface TeacherHeaderProps {
  teacherName: string;
}

export default function TeacherHeader({ teacherName }: TeacherHeaderProps) {
  const trimmedName = teacherName.trim();

  const displayName = trimmedName
    ? trimmedName.endsWith("Hazrat") || trimmedName.endsWith("Teacher")
      ? trimmedName
      : `${trimmedName} Hazrat`
    : "Teacher";

  return (
    <header className="bg-primary text-white">
      <div className="fix flex items-center justify-between gap-3 py-4">
        <div className="min-w-0">
          <h1 className="truncate text-base font-semibold">Madrasa-e-Taiba</h1>
          <p className="mt-0.5 text-xs text-primary-light">Teacher Portal</p>
        </div>

        <div className="shrink-0 text-right">
          <p className="max-w-[160px] truncate text-sm font-medium sm:max-w-xs">
            {displayName}
          </p>
          <p className="text-xs text-primary-light">Teacher</p>
        </div>
      </div>
    </header>
  );
}
