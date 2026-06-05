import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { listNotifications } from "@/lib/student.functions";
import { PageHeader } from "@/components/dashboard-ui";
import { Bell } from "lucide-react";

const q = queryOptions({ queryKey: ["notifications"], queryFn: () => listNotifications() });

export const Route = createFileRoute("/_authenticated/admin/notifications")({
  loader: ({ context }) => context.queryClient.ensureQueryData(q),
  component: Page,
  errorComponent: ({ error }) => <div className="p-8 text-sm text-destructive">{error.message}</div>,
});

function Page() {
  const { data } = useSuspenseQuery(q);
  return (
    <div>
      <PageHeader title="Notifications" subtitle="Recent activity" />
      <div className="space-y-2">
        {data.map((n) => (
          <div key={n.id} className="flex items-start gap-3 rounded-xl border border-border bg-card p-4 shadow-sm">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand"><Bell className="h-4 w-4" /></div>
            <div className="flex-1">
              <div className="font-medium">{n.title}</div>
              {n.body && <div className="text-sm text-muted-foreground">{n.body}</div>}
              <div className="mt-1 text-xs text-muted-foreground">{new Date(n.created_at).toLocaleString()}</div>
            </div>
          </div>
        ))}
        {data.length === 0 && <div className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">No notifications</div>}
      </div>
    </div>
  );
}
