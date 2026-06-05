import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Users, UserCheck, BookOpen, Video } from "lucide-react";
import { getAdminDashboard } from "@/lib/admin.functions";
import { StatCard, PageHeader } from "@/components/dashboard-ui";

const q = queryOptions({ queryKey: ["admin-dashboard"], queryFn: () => getAdminDashboard() });

export const Route = createFileRoute("/_authenticated/admin/dashboard")({
  loader: ({ context }) => context.queryClient.ensureQueryData(q),
  component: Page,
  errorComponent: ({ error }) => <div className="p-8 text-sm text-destructive">{error.message}</div>,
});

function Page() {
  const { data } = useSuspenseQuery(q);
  return (
    <div>
      <PageHeader title="Admin Dashboard" subtitle="Overview of your institute" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Students" value={data.totalStudents} icon={<Users className="h-5 w-5" />} />
        <StatCard label="Pending Approvals" value={data.pendingApprovals} icon={<UserCheck className="h-5 w-5" />} accent="bg-warning-bg text-warning" />
        <StatCard label="Total Courses" value={data.totalCourses} icon={<BookOpen className="h-5 w-5" />} accent="bg-accent/10 text-accent" />
        <StatCard label="Total Videos" value={data.totalVideos} icon={<Video className="h-5 w-5" />} accent="bg-success-bg text-success" />
      </div>
    </div>
  );
}
