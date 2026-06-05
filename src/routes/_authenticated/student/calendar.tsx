import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { listStudentVideos } from "@/lib/student.functions";
import { PageHeader } from "@/components/dashboard-ui";
import { Input } from "@/components/ui/input";
import { Calendar, Play } from "lucide-react";

export const Route = createFileRoute("/_authenticated/student/calendar")({ component: Page });

function Page() {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const q = useQuery({ queryKey: ["cal-videos", date], queryFn: () => listStudentVideos({ data: { date } }) });

  return (
    <div>
      <PageHeader title="Class Calendar" subtitle="Browse recordings by date" />
      <div className="mb-5 flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <Calendar className="h-5 w-5 text-brand" />
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-auto" />
        <div className="text-sm text-muted-foreground">Showing recordings for selected date</div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {(q.data ?? []).map((v: any) => (
          <Link key={v.id} to="/student/classes/$videoId" params={{ videoId: v.id }} className="flex items-center gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm hover:border-brand">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand text-white"><Play className="h-5 w-5" /></div>
            <div className="flex-1">
              <div className="font-semibold">{v.title}</div>
              <div className="text-xs text-muted-foreground">{v.courses?.name} · {v.used}/3 viewed</div>
            </div>
          </Link>
        ))}
        {q.data && q.data.length === 0 && (
          <div className="col-span-full rounded-2xl border border-dashed p-10 text-center text-muted-foreground">
            No recording available.
          </div>
        )}
      </div>
    </div>
  );
}
