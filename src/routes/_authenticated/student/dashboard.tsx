import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getStudentDashboard } from "@/lib/student.functions";
import { BookOpen, Video, Bell, Calendar, MessageCircle, Sparkles } from "lucide-react";

const q = queryOptions({ queryKey: ["student-dashboard"], queryFn: () => getStudentDashboard() });

export const Route = createFileRoute("/_authenticated/student/dashboard")({
  loader: ({ context }) => context.queryClient.ensureQueryData(q),
  component: Page,
  errorComponent: ({ error }) => <div className="p-8 text-sm text-destructive">{error.message}</div>,
});

function Page() {
  const { data } = useSuspenseQuery(q);
  const p = data.profile!;
  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div
        className="relative overflow-hidden rounded-3xl p-8 text-white shadow-lg"
        style={{ background: "linear-gradient(135deg, #083324 0%, #0f5c3e 100%)" }}
      >
        <div className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-accent/20 blur-3xl" />
        <div className="relative">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest opacity-80"><Sparkles className="h-3.5 w-3.5" />Welcome back</div>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">{p.full_name}</h1>
          <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2 md:grid-cols-4">
            <Pill label="Student ID" value={p.student_id} />
            <Pill label="Username" value={p.username} />
            <Pill label="Courses" value={String(data.assignments.length)} />
            <Pill label="Status" value={p.status} />
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Assigned courses */}
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold"><BookOpen className="h-4 w-4 text-brand" />Assigned Courses</div>
          <div className="space-y-2">
            {data.assignments.map((a: any, i: number) => (
              <div key={i} className="rounded-lg bg-muted/40 px-3 py-2 text-sm">
                <div className="font-medium">{a.courses?.name}</div>
                <div className="text-xs text-muted-foreground">{a.batches?.name}</div>
              </div>
            ))}
            {data.assignments.length === 0 && <div className="text-sm text-muted-foreground">None yet</div>}
          </div>
        </div>

        {/* Recent recordings */}
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold"><Video className="h-4 w-4 text-brand" />Recent Recorded Classes</div>
            <Link to="/student/classes" className="text-xs font-medium text-brand hover:underline">View all →</Link>
          </div>
          <div className="space-y-2">
            {data.recentVideos.map((v: any) => (
              <Link key={v.id} to="/student/classes/$videoId" params={{ videoId: v.id }} className="flex items-center justify-between rounded-lg border border-border bg-muted/20 px-3 py-2.5 text-sm hover:bg-muted/40">
                <div>
                  <div className="font-medium">{v.title}</div>
                  <div className="text-xs text-muted-foreground">{v.courses?.name} · {v.class_date}</div>
                </div>
                <span className="text-xs text-brand">Watch →</span>
              </Link>
            ))}
            {data.recentVideos.length === 0 && <div className="text-sm text-muted-foreground">No recordings yet</div>}
          </div>
        </div>

        {/* Notifications */}
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold"><Bell className="h-4 w-4 text-brand" />Notifications</div>
          <div className="space-y-2">
            {data.notifications.map((n) => (
              <div key={n.id} className="rounded-lg bg-muted/40 px-3 py-2 text-sm">
                <div className="font-medium">{n.title}</div>
                {n.body && <div className="text-xs text-muted-foreground">{n.body}</div>}
              </div>
            ))}
            {data.notifications.length === 0 && <div className="text-sm text-muted-foreground">All caught up</div>}
          </div>
        </div>

        {/* Quick access */}
        <div className="rounded-2xl border border-border bg-card p-5 shadow-sm lg:col-span-2">
          <div className="mb-3 text-sm font-semibold">Quick Access</div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            <Quick to="/student/classes" icon={<Video className="h-5 w-5" />} label="All Classes" />
            <Quick to="/student/calendar" icon={<Calendar className="h-5 w-5" />} label="Calendar" />
            <Quick to="/student/notifications" icon={<Bell className="h-5 w-5" />} label="Notifications" />
            <Quick to="/student/contact" icon={<MessageCircle className="h-5 w-5" />} label="Contact" />
          </div>
        </div>
      </div>
    </div>
  );
}

function Pill({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white/10 px-3.5 py-2.5 backdrop-blur">
      <div className="text-[10px] uppercase tracking-wider opacity-70">{label}</div>
      <div className="text-sm font-semibold capitalize">{value}</div>
    </div>
  );
}

function Quick({ to, icon, label }: { to: string; icon: React.ReactNode; label: string }) {
  return (
    <Link to={to} className="group flex flex-col items-start gap-2 rounded-xl border border-border bg-muted/20 p-4 transition hover:border-brand hover:bg-brand/5">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand/10 text-brand group-hover:bg-brand group-hover:text-white">{icon}</div>
      <div className="text-sm font-medium">{label}</div>
    </Link>
  );
}
