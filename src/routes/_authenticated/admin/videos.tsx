import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, useQueryClient, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { listVideosAdmin, createVideo, updateVideo, deleteVideo, listCoursesAndBatches } from "@/lib/admin.functions";
import { PageHeader } from "@/components/dashboard-ui";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Pencil, Trash2, Plus } from "lucide-react";
import { toast } from "sonner";

const q = queryOptions({ queryKey: ["admin-videos"], queryFn: () => listVideosAdmin() });
const cbQ = queryOptions({ queryKey: ["admin-cb"], queryFn: () => listCoursesAndBatches() });

export const Route = createFileRoute("/_authenticated/admin/videos")({
  loader: ({ context }) => context.queryClient.ensureQueryData(q),
  component: Page,
  errorComponent: ({ error }) => <div className="p-8 text-sm text-destructive">{error.message}</div>,
});

type V = { id?: string; title: string; video_url: string; course_id: string; batch_id: string; class_date: string };
const empty: V = { title: "", video_url: "", course_id: "", batch_id: "", class_date: new Date().toISOString().slice(0, 10) };

function Page() {
  const { data: videos } = useSuspenseQuery(q);
  const cb = useQuery(cbQ);
  const qc = useQueryClient();
  const create = useServerFn(createVideo);
  const update = useServerFn(updateVideo);
  const del = useServerFn(deleteVideo);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<V>(empty);

  function refresh() { qc.invalidateQueries({ queryKey: ["admin-videos"] }); qc.invalidateQueries({ queryKey: ["admin-dashboard"] }); }

  async function save() {
    try {
      const payload = { title: form.title, video_url: form.video_url, course_id: form.course_id, batch_id: form.batch_id, class_date: form.class_date };
      if (form.id) await update({ data: { ...payload, id: form.id } });
      else await create({ data: payload });
      toast.success("Saved");
      setOpen(false); setForm(empty); refresh();
    } catch (e) { toast.error((e as Error).message); }
  }

  const batches = (cb.data?.batches ?? []).filter((b) => b.course_id === form.course_id);

  return (
    <div>
      <PageHeader
        title="Video Management"
        subtitle="Upload and manage recorded classes"
        action={
          <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) setForm(empty); }}>
            <DialogTrigger asChild>
              <Button className="bg-brand text-white hover:bg-brand-light"><Plus className="mr-1 h-4 w-4" />Add video</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>{form.id ? "Edit" : "Add"} video</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div className="space-y-1.5"><Label>Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} maxLength={200} /></div>
                <div className="space-y-1.5"><Label>Video URL (YouTube, Vimeo, mp4 link…)</Label><Input value={form.video_url} onChange={(e) => setForm({ ...form, video_url: e.target.value })} maxLength={500} /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Course</Label>
                    <Select value={form.course_id} onValueChange={(v) => setForm({ ...form, course_id: v, batch_id: "" })}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>{(cb.data?.courses ?? []).map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Batch</Label>
                    <Select value={form.batch_id} onValueChange={(v) => setForm({ ...form, batch_id: v })} disabled={!form.course_id}>
                      <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                      <SelectContent>{batches.map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-1.5"><Label>Class date</Label><Input type="date" value={form.class_date} onChange={(e) => setForm({ ...form, class_date: e.target.value })} /></div>
                <Button onClick={save} className="w-full bg-brand text-white hover:bg-brand-light">Save</Button>
              </div>
            </DialogContent>
          </Dialog>
        }
      />
      <div className="rounded-2xl border border-border bg-card shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-5 py-3 font-semibold">Title</th>
                <th className="px-5 py-3 font-semibold">Course</th>
                <th className="px-5 py-3 font-semibold">Batch</th>
                <th className="px-5 py-3 font-semibold">Class Date</th>
                <th className="px-5 py-3 font-semibold">Uploaded</th>
                <th className="px-5 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {videos.map((v: any) => (
                <tr key={v.id} className="border-b border-border last:border-0 hover:bg-muted/30">
                  <td className="px-5 py-3.5 font-medium">{v.title}</td>
                  <td className="px-5 py-3.5">{v.courses?.name}</td>
                  <td className="px-5 py-3.5">{v.batches?.name}</td>
                  <td className="px-5 py-3.5">{v.class_date}</td>
                  <td className="px-5 py-3.5 text-muted-foreground">{new Date(v.uploaded_at).toLocaleDateString()}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="ghost" onClick={() => { setForm({ id: v.id, title: v.title, video_url: v.video_url, course_id: v.course_id, batch_id: v.batch_id, class_date: v.class_date }); setOpen(true); }}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={async () => { if (confirm("Delete this video?")) { await del({ data: { id: v.id } }); refresh(); } }}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {videos.length === 0 && <tr><td colSpan={6} className="px-5 py-12 text-center text-muted-foreground">No videos yet</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
