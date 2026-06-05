import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getWatchCounts } from "@/lib/admin.functions";
import { PageHeader } from "@/components/dashboard-ui";

const q = queryOptions({ queryKey: ["admin-watch"], queryFn: () => getWatchCounts() });

export const Route = createFileRoute("/_authenticated/admin/watch-counts")({
  loader: ({ context }) => context.queryClient.ensureQueryData(q),
  component: Page,
  errorComponent: ({ error }) => <div className="p-8 text-sm text-destructive">{error.message}</div>,
});

function Page() {
  const { data } = useSuspenseQuery(q);
  return (
    <div>
      <PageHeader title="Watch Count Monitoring" subtitle="3 views allowed per student per video" />
      <div className="space-y-4">
        {data.map((v: any) => (
          <div key={v.id} className="rounded-2xl border border-border bg-card p-5 shadow-sm">
            <div className="mb-3 flex items-end justify-between">
              <div>
                <div className="text-base font-semibold">{v.title}</div>
                <div className="text-xs text-muted-foreground">{v.courses?.name} · {v.class_date}</div>
              </div>
              <div className="text-sm text-muted-foreground">{v.watchers.length} student(s) watched</div>
            </div>
            {v.watchers.length > 0 ? (
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {v.watchers.map((w: any) => (
                  <div key={w.student_id} className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2 text-sm">
                    <div>
                      <div className="font-medium">{w.full_name}</div>
                      <div className="text-xs text-muted-foreground">{w.sid}</div>
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${w.count >= 3 ? "bg-danger-bg text-destructive" : w.count === 2 ? "bg-warning-bg text-warning" : "bg-success-bg text-success"}`}>
                      {w.count}/3
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-sm text-muted-foreground">No views yet</div>
            )}
          </div>
        ))}
        {data.length === 0 && <div className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">No videos yet</div>}
      </div>
    </div>
  );
}
