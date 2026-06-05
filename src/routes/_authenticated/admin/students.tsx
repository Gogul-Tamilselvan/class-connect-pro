import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useQuery, useSuspenseQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  listStudents, setStudentStatus, getStudentDetails, assignStudent, unassignStudent, listCoursesAndBatches,
} from "@/lib/admin.functions";
import { PageHeader } from "@/components/dashboard-ui";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, X } from "lucide-react";
import { toast } from "sonner";

const studentsQ = queryOptions({ queryKey: ["admin-students"], queryFn: () => listStudents() });
const cbQ = queryOptions({ queryKey: ["admin-cb"], queryFn: () => listCoursesAndBatches() });

export const Route = createFileRoute("/_authenticated/admin/students")({
  loader: ({ context }) => context.queryClient.ensureQueryData(studentsQ),
  component: Page,
  errorComponent: ({ error }) => <div className="p-8 text-sm text-destructive">{error.message}</div>,
});

function statusBadge(s: string) {
  if (s === "approved") return <Badge className="bg-success-bg text-success hover:bg-success-bg">Approved</Badge>;
  if (s === "pending") return <Badge className="bg-warning-bg text-warning hover:bg-warning-bg">Pending</Badge>;
  return <Badge className="bg-danger-bg text-destructive hover:bg-danger-bg">Rejected</Badge>;
}

function Page() {
  const { data: students } = useSuspenseQuery(studentsQ);
  const qc = useQueryClient();
  const setStatus = useServerFn(setStudentStatus);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string | null>(null);

  const filtered = students.filter((s) =>
    [s.full_name, s.email, s.student_id, s.username].some((f) => f?.toLowerCase().includes(search.toLowerCase())),
  );

  async function update(id: string, status: "approved" | "rejected") {
    try {
      await setStatus({ data: { studentId: id, status } });
      toast.success(`Student ${status}`);
      qc.invalidateQueries({ queryKey: ["admin-students"] });
      qc.invalidateQueries({ queryKey: ["admin-dashboard"] });
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <div>
      <PageHeader
        title="Student Management"
        subtitle="Approve registrations, view details, assign courses"
        action={
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search students…" value={search} onChange={(e) => setSearch(e.target.value)} className="w-64 pl-9" />
          </div>
        }
      />
      <div className="rounded-2xl border border-border bg-card shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-5 py-3 font-semibold">Name</th>
                <th className="px-5 py-3 font-semibold">Student ID</th>
                <th className="px-5 py-3 font-semibold">Username</th>
                <th className="px-5 py-3 font-semibold">Mobile</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((s) => (
                <tr key={s.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                  <td className="px-5 py-3.5">
                    <div className="font-medium">{s.full_name}</div>
                    <div className="text-xs text-muted-foreground">{s.email}</div>
                  </td>
                  <td className="px-5 py-3.5">{s.student_id}</td>
                  <td className="px-5 py-3.5">{s.username}</td>
                  <td className="px-5 py-3.5">{s.mobile}</td>
                  <td className="px-5 py-3.5">{statusBadge(s.status)}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex justify-end gap-2">
                      {s.status === "pending" && (
                        <>
                          <Button size="sm" onClick={() => update(s.id, "approved")} className="bg-success text-white hover:bg-success/90">Approve</Button>
                          <Button size="sm" variant="outline" onClick={() => update(s.id, "rejected")}>Reject</Button>
                        </>
                      )}
                      <Button size="sm" variant="outline" onClick={() => setSelected(s.id)}>View</Button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={6} className="px-5 py-12 text-center text-muted-foreground">No students found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      {selected && <StudentDetails id={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}

function StudentDetails({ id, onClose }: { id: string; onClose: () => void }) {
  const getDetails = useServerFn(getStudentDetails);
  const assign = useServerFn(assignStudent);
  const unassign = useServerFn(unassignStudent);
  const qc = useQueryClient();
  const detailsQ = useQuery({ queryKey: ["student-details", id], queryFn: () => getDetails({ data: { studentId: id } }) });
  const cb = useQuery(cbQ);
  const [courseId, setCourseId] = useState<string>("");
  const [batchId, setBatchId] = useState<string>("");

  const batchesForCourse = (cb.data?.batches ?? []).filter((b) => b.course_id === courseId);

  async function doAssign() {
    if (!courseId || !batchId) return toast.error("Pick course and batch");
    try {
      await assign({ data: { studentId: id, courseId, batchId } });
      toast.success("Assigned");
      detailsQ.refetch();
      qc.invalidateQueries({ queryKey: ["admin-students"] });
    } catch (e) { toast.error((e as Error).message); }
  }

  async function doUnassign(aid: string) {
    try {
      await unassign({ data: { assignmentId: aid } });
      detailsQ.refetch();
    } catch (e) { toast.error((e as Error).message); }
  }

  const p = detailsQ.data?.profile;

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader><DialogTitle>Student details</DialogTitle></DialogHeader>
        {p ? (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <Info label="Full Name" value={p.full_name} />
              <Info label="Student ID" value={p.student_id} />
              <Info label="Username" value={p.username} />
              <Info label="Email" value={p.email} />
              <Info label="Mobile" value={p.mobile} />
              <Info label="Registered" value={new Date(p.created_at).toLocaleDateString()} />
              <Info label="Status" value={p.status} />
            </div>
            <div>
              <div className="mb-2 text-sm font-semibold">Assignments</div>
              <div className="space-y-2">
                {(detailsQ.data?.assignments ?? []).map((a: any) => (
                  <div key={a.id} className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm">
                    <span>{a.courses?.name} — <span className="text-muted-foreground">{a.batches?.name}</span></span>
                    <Button size="sm" variant="ghost" onClick={() => doUnassign(a.id)}><X className="h-4 w-4" /></Button>
                  </div>
                ))}
                {(detailsQ.data?.assignments ?? []).length === 0 && (
                  <div className="text-sm text-muted-foreground">No assignments yet</div>
                )}
              </div>
            </div>
            <div className="rounded-lg border border-border p-4">
              <div className="mb-3 text-sm font-semibold">Assign to course + batch</div>
              <div className="grid grid-cols-3 gap-2">
                <Select value={courseId} onValueChange={(v) => { setCourseId(v); setBatchId(""); }}>
                  <SelectTrigger><SelectValue placeholder="Course" /></SelectTrigger>
                  <SelectContent>
                    {(cb.data?.courses ?? []).map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Select value={batchId} onValueChange={setBatchId} disabled={!courseId}>
                  <SelectTrigger><SelectValue placeholder="Batch" /></SelectTrigger>
                  <SelectContent>
                    {batchesForCourse.map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Button onClick={doAssign} className="bg-brand text-white hover:bg-brand-light">Assign</Button>
              </div>
            </div>
          </div>
        ) : <div className="py-8 text-center text-sm text-muted-foreground">Loading…</div>}
      </DialogContent>
    </Dialog>
  );
}

function Info({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-0.5 font-medium">{value ?? "—"}</div>
    </div>
  );
}
