import { createFileRoute, Link, useParams } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getVideoForPlayback, recordVideoView } from "@/lib/student.functions";
import { Button } from "@/components/ui/button";
import { ArrowLeft, AlertCircle, Play } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/student/classes/$videoId")({ component: Page });

function ytEmbed(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) return `https://www.youtube.com/embed/${u.pathname.slice(1)}`;
    if (u.hostname.includes("youtube.com")) {
      const id = u.searchParams.get("v");
      if (id) return `https://www.youtube.com/embed/${id}`;
    }
    if (u.hostname.includes("vimeo.com")) return `https://player.vimeo.com/video/${u.pathname.split("/").pop()}`;
  } catch { return null; }
  return null;
}

function Page() {
  const { videoId } = useParams({ from: "/_authenticated/student/classes/$videoId" });
  const qc = useQueryClient();
  const fetchVideo = useServerFn(getVideoForPlayback);
  const recordView = useServerFn(recordVideoView);
  const q = useQuery({ queryKey: ["video", videoId], queryFn: () => fetchVideo({ data: { videoId } }) });
  const [playing, setPlaying] = useState(false);

  async function onPlay() {
    try {
      await recordView({ data: { videoId } });
      setPlaying(true);
      qc.invalidateQueries({ queryKey: ["video", videoId] });
      qc.invalidateQueries({ queryKey: ["student-videos"] });
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  if (!q.data) return <div className="p-8 text-sm text-muted-foreground">Loading…</div>;
  const { video, used, max } = q.data;
  const remaining = max - used;
  const limitReached = used >= max;
  const embed = ytEmbed(video.video_url);

  return (
    <div className="mx-auto max-w-4xl">
      <Link to="/student/classes" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-brand">
        <ArrowLeft className="h-4 w-4" />Back to classes
      </Link>
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{video.title}</h1>
            <div className="mt-1 text-sm text-muted-foreground">
              {(video as any).courses?.name} · {(video as any).batches?.name} · {video.class_date}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs uppercase tracking-wider text-muted-foreground">Views</div>
            <div className={`mt-1 inline-block rounded-full px-3 py-1 text-sm font-semibold ${limitReached ? "bg-danger-bg text-destructive" : used === 2 ? "bg-warning-bg text-warning" : "bg-success-bg text-success"}`}>
              {used}/{max} used · {remaining} remaining
            </div>
          </div>
        </div>

        {limitReached ? (
          <div className="flex flex-col items-center gap-3 rounded-xl bg-danger-bg p-10 text-center text-destructive">
            <AlertCircle className="h-10 w-10" />
            <div className="text-lg font-semibold">Maximum viewing limit reached for this recording.</div>
            <div className="text-sm">You have used all {max} of your allowed views.</div>
          </div>
        ) : !playing ? (
          <div className="flex flex-col items-center justify-center rounded-xl bg-gradient-to-br from-brand to-brand-light p-16 text-white">
            <button onClick={onPlay} className="flex h-20 w-20 items-center justify-center rounded-full bg-accent text-white shadow-lg transition hover:scale-105">
              <Play className="h-8 w-8 fill-current" />
            </button>
            <div className="mt-4 text-sm opacity-90">Click play to start (this will use 1 view)</div>
          </div>
        ) : embed ? (
          <div className="aspect-video overflow-hidden rounded-xl bg-black">
            <iframe src={embed} className="h-full w-full" allow="autoplay; encrypted-media" allowFullScreen />
          </div>
        ) : (
          <video src={video.video_url} controls autoPlay className="w-full rounded-xl bg-black" />
        )}
      </div>
    </div>
  );
}
