import TeacherHeader from "@/components/teacher/layout/TeacherHeader";
import TeacherBottomNav from "@/components/teacher/layout/TeacherBottomNav";

interface TeacherLayoutProps {
  children: React.ReactNode;
}

export default function TeacherLayout({
  children,
}: TeacherLayoutProps) {
  return (
    <>
      <TeacherHeader teacherName="Teacher" />

      <main className="fix min-h-screen pb-20 pt-5">
        {children}
      </main>

      <TeacherBottomNav />
    </>
  );
}
