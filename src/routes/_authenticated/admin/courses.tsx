import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  listCoursesAndBatches, createCourse, deleteCourse, createBatch, deleteBatch,
} from "@/lib/admin.functions";
import { PageHeader } from "@/components/dashboard-ui";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

const q = queryOptions({ queryKey: ["admin-cb"], queryFn: () => listCoursesAndBatches() });

export const Route = createFileRoute("/_authenticated/admin/courses")({
  loader: ({ context }) => context.queryClient.ensureQueryData(q),
  component: Page,
  errorComponent: ({ error }) => <div className="p-8 text-sm text-destructive">{error.message}</div>,
});

function Page() {
  const { data } = useSuspenseQuery(q);
  const qc = useQueryClient();
  const addCourse = useServerFn(createCourse);
  const delCourse = useServerFn(deleteCourse);
  const addBatch = useServerFn(createBatch);
  const delBatch = useServerFn(deleteBatch);
  const [courseName, setCourseName] = useState("");
  const [batchInputs, setBatchInputs] = useState<Record<string, string>>({});

  function refresh() { qc.invalidateQueries({ queryKey: ["admin-cb"] }); qc.invalidateQueries({ queryKey: ["admin-dashboard"] }); }

  async function onAddCourse() {
    if (!courseName.trim()) return;
    try { await addCourse({ data: { name: courseName.trim() } }); setCourseName(""); refresh(); }
    catch (e) { toast.error((e as Error).message); }
  }

  return (
    <div>
      <PageHeader title="Courses & Batches" subtitle="Organize your curriculum" />
      <div className="mb-6 flex gap-2 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <Input placeholder="New course name" value={courseName} onChange={(e) => setCourseName(e.target.value)} maxLength={120} />
        <Button onClick={onAddCourse} className="bg-brand text-white hover:bg-brand-light">Add course</Button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {data.courses.map((c) => {
          const cBatches = data.batches.filter((b) => b.course_id === c.id);
          const inp = batchInputs[c.id] ?? "";
          return (
            <div key={c.id} className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <div className="mb-3 flex items-center justify-between">
                <div className="text-base font-semibold">{c.name}</div>
                <Button size="sm" variant="ghost" onClick={async () => { await delCourse({ data: { id: c.id } }); refresh(); }}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <div className="space-y-2">
                {cBatches.map((b) => (
                  <div key={b.id} className="flex items-center justify-between rounded-lg bg-muted/40 px-3 py-2 text-sm">
                    <span>{b.name}</span>
                    <Button size="sm" variant="ghost" onClick={async () => { await delBatch({ data: { id: b.id } }); refresh(); }}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
                {cBatches.length === 0 && <div className="text-xs text-muted-foreground">No batches yet</div>}
              </div>
              <div className="mt-3 flex gap-2">
                <Input
                  placeholder="Add batch"
                  value={inp}
                  onChange={(e) => setBatchInputs((s) => ({ ...s, [c.id]: e.target.value }))}
                  maxLength={120}
                />
                <Button
                  onClick={async () => {
                    if (!inp.trim()) return;
                    try { await addBatch({ data: { courseId: c.id, name: inp.trim() } }); setBatchInputs((s) => ({ ...s, [c.id]: "" })); refresh(); }
                    catch (e) { toast.error((e as Error).message); }
                  }}
                >Add</Button>
              </div>
            </div>
          );
        })}
        {data.courses.length === 0 && (
          <div className="rounded-2xl border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
            No courses yet. Add one above.
          </div>
        )}
      </div>
    </div>
  );
}
