import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { listStudentVideos, listAssignedCourses } from "@/lib/student.functions";
import { PageHeader } from "@/components/dashboard-ui";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Calendar, Play } from "lucide-react";

export const Route = createFileRoute("/_authenticated/student/classes")({ component: Page });

function Page() {
  const [search, setSearch] = useState("");
  const [date, setDate] = useState("");
  const [courseId, setCourseId] = useState("");

  const coursesQ = useQuery({ queryKey: ["assigned-courses"], queryFn: () => listAssignedCourses() });
  const vQ = useQuery({
    queryKey: ["student-videos", { search, date, courseId }],
    queryFn: () => listStudentVideos({ data: {
      search: search || undefined,
      date: date || undefined,
      courseId: courseId || undefined,
    } }),
  });

  return (
    <div>
      <PageHeader title="Recorded Classes" subtitle="Your assigned video library" />
      <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_180px_220px]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search recordings…" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        <Select value={courseId || "all"} onValueChange={(v) => setCourseId(v === "all" ? "" : v)}>
          <SelectTrigger><SelectValue placeholder="All courses" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All courses</SelectItem>
            {(coursesQ.data ?? []).map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(vQ.data ?? []).map((v: any) => (
          <Link key={v.id} to="/student/classes/$videoId" params={{ videoId: v.id }} className="group rounded-2xl border border-border bg-card p-5 shadow-sm transition hover:border-brand hover:shadow-md">
            <div className="mb-3 flex h-32 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-brand-light text-white">
              <Play className="h-10 w-10 opacity-80 transition group-hover:scale-110" />
            </div>
            <div className="text-base font-semibold leading-snug">{v.title}</div>
            <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
              <Calendar className="h-3.5 w-3.5" />{v.class_date} · {v.courses?.name}
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${v.used >= 3 ? "bg-danger-bg text-destructive" : v.used === 2 ? "bg-warning-bg text-warning" : "bg-success-bg text-success"}`}>
                {v.used}/3 viewed
              </span>
              <span className="text-xs font-medium text-brand">Watch →</span>
            </div>
          </Link>
        ))}
        {vQ.data && vQ.data.length === 0 && (
          <div className="col-span-full rounded-2xl border border-dashed p-10 text-center text-muted-foreground">
            {date ? "No recording available for this date." : "No recordings found."}
          </div>
        )}
      </div>
    </div>
  );
}
