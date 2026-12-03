
interface TeacherHeaderProps {
  teacherName: string;
}

export default function TeacherHeader({
  teacherName,
}: TeacherHeaderProps) {
  return (
    <header className="bg-primary text-white">
      <div className="fix flex items-center justify-between py-4">
        <div>
          <h1 className="text-base font-semibold">
            Madrasa-e-Taiba
          </h1>
          <p className="mt-1 text-xs text-primary-light">
            Teacher Portal
          </p>
        </div>

        <div className="text-right">
          <p className="text-sm font-medium">
            {teacherName}
          </p>
          <p className="text-xs text-primary-light">
            Teacher
          </p>
        </div>
      </div>
    </header>
  );
}
