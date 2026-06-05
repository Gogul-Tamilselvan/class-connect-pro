import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const getStudentDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const [{ data: profile }, { data: assignments }, { data: notifications }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
      supabase
        .from("student_assignments")
        .select("course_id, batch_id, courses(name), batches(name)")
        .eq("student_id", userId),
      supabase
        .from("notifications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(5),
    ]);
    const { data: recentVideos } = await supabase
      .from("videos")
      .select("*, courses(name)")
      .order("class_date", { ascending: false })
      .limit(5);
    return {
      profile,
      assignments: assignments ?? [],
      notifications: notifications ?? [],
      recentVideos: recentVideos ?? [],
    };
  });

export const listStudentVideos = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      courseId: z.string().uuid().optional(),
      search: z.string().max(120).optional(),
    }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const { supabase, userId } = context;
    let q = supabase
      .from("videos")
      .select("*, courses(name), batches(name)")
      .order("class_date", { ascending: false });
    if (data.date) q = q.eq("class_date", data.date);
    if (data.courseId) q = q.eq("course_id", data.courseId);
    if (data.search) q = q.ilike("title", `%${data.search}%`);
    const { data: videos, error } = await q;
    if (error) throw new Error(error.message);

    // attach view counts
    const ids = (videos ?? []).map((v) => v.id);
    let viewCounts: Record<string, number> = {};
    if (ids.length) {
      const { data: views } = await supabase
        .from("video_views")
        .select("video_id")
        .in("video_id", ids)
        .eq("student_id", userId);
      for (const v of views ?? []) viewCounts[v.video_id] = (viewCounts[v.video_id] ?? 0) + 1;
    }
    return (videos ?? []).map((v) => ({ ...v, used: viewCounts[v.id] ?? 0 }));
  });

export const getVideoForPlayback = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ videoId: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    const { supabase, userId } = context;
    const { data: video, error } = await supabase
      .from("videos")
      .select("*, courses(name), batches(name)")
      .eq("id", data.videoId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!video) throw new Error("Video not found or not assigned to you");
    const { count } = await supabase
      .from("video_views")
      .select("*", { count: "exact", head: true })
      .eq("video_id", data.videoId)
      .eq("student_id", userId);
    return { video, used: count ?? 0, max: 3 };
  });

export const recordVideoView = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ videoId: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    const { supabase, userId } = context;
    // Verify access through RLS by checking video exists for user
    const { data: video, error: vErr } = await supabase
      .from("videos")
      .select("id")
      .eq("id", data.videoId)
      .maybeSingle();
    if (vErr) throw new Error(vErr.message);
    if (!video) throw new Error("Video not available");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { count } = await supabaseAdmin
      .from("video_views")
      .select("*", { count: "exact", head: true })
      .eq("video_id", data.videoId)
      .eq("student_id", userId);
    const used = count ?? 0;
    if (used >= 3) {
      throw new Error("Maximum viewing limit reached for this recording.");
    }
    const { error } = await supabaseAdmin
      .from("video_views")
      .insert({ video_id: data.videoId, student_id: userId });
    if (error) throw new Error(error.message);
    return { used: used + 1, remaining: 3 - (used + 1) };
  });

export const listNotifications = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("notifications")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const markNotificationRead = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    await context.supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("id", data.id);
    return { ok: true };
  });

export const listAssignedCourses = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase
      .from("student_assignments")
      .select("course_id, courses(id, name)")
      .eq("student_id", context.userId);
    // unique courses
    const map = new Map<string, { id: string; name: string }>();
    for (const r of (data ?? []) as Array<{ courses: { id: string; name: string } | null }>) {
      if (r.courses) map.set(r.courses.id, r.courses);
    }
    return Array.from(map.values());
  });
