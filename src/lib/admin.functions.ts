import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function assertAdmin(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Forbidden: admin only");
}

// ───── Dashboard ─────
export const getAdminDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [students, pending, courses, videos] = await Promise.all([
      supabaseAdmin.from("profiles").select("*", { count: "exact", head: true }),
      supabaseAdmin.from("profiles").select("*", { count: "exact", head: true }).eq("status", "pending"),
      supabaseAdmin.from("courses").select("*", { count: "exact", head: true }),
      supabaseAdmin.from("videos").select("*", { count: "exact", head: true }),
    ]);
    return {
      totalStudents: students.count ?? 0,
      pendingApprovals: pending.count ?? 0,
      totalCourses: courses.count ?? 0,
      totalVideos: videos.count ?? 0,
    };
  });

// ───── Students ─────
export const listStudents = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("profiles")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const setStudentStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      studentId: z.string().uuid(),
      status: z.enum(["approved", "rejected", "pending"]),
    }).parse(d),
  )
  .handler(async ({ context, data }) => {
    await assertAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("profiles")
      .update({ status: data.status })
      .eq("id", data.studentId);
    if (error) throw new Error(error.message);
    if (data.status === "approved") {
      await supabaseAdmin.from("notifications").insert({
        user_id: data.studentId,
        title: "Registration approved",
        body: "Your account has been approved. You can now access your dashboard.",
      });
    }
    return { ok: true };
  });

export const getStudentDetails = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ studentId: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    await assertAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [{ data: profile }, { data: assignments }] = await Promise.all([
      supabaseAdmin.from("profiles").select("*").eq("id", data.studentId).maybeSingle(),
      supabaseAdmin
        .from("student_assignments")
        .select("id, course_id, batch_id, courses(name), batches(name)")
        .eq("student_id", data.studentId),
    ]);
    return { profile, assignments: assignments ?? [] };
  });

export const assignStudent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      studentId: z.string().uuid(),
      courseId: z.string().uuid(),
      batchId: z.string().uuid(),
    }).parse(d),
  )
  .handler(async ({ context, data }) => {
    await assertAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("student_assignments").insert({
      student_id: data.studentId,
      course_id: data.courseId,
      batch_id: data.batchId,
    });
    if (error && !error.message.includes("duplicate")) throw new Error(error.message);
    await supabaseAdmin.from("notifications").insert({
      user_id: data.studentId,
      title: "New course assigned",
      body: "You have been assigned to a new course/batch.",
    });
    return { ok: true };
  });

export const unassignStudent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ assignmentId: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    await assertAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("student_assignments").delete().eq("id", data.assignmentId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ───── Courses & Batches ─────
export const listCoursesAndBatches = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [{ data: courses }, { data: batches }] = await Promise.all([
      supabaseAdmin.from("courses").select("*").order("created_at"),
      supabaseAdmin.from("batches").select("*").order("created_at"),
    ]);
    return { courses: courses ?? [], batches: batches ?? [] };
  });

export const createCourse = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ name: z.string().min(1).max(120) }).parse(d))
  .handler(async ({ context, data }) => {
    await assertAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("courses").insert({ name: data.name });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteCourse = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    await assertAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("courses").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const createBatch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ courseId: z.string().uuid(), name: z.string().min(1).max(120) }).parse(d),
  )
  .handler(async ({ context, data }) => {
    await assertAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("batches")
      .insert({ course_id: data.courseId, name: data.name });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteBatch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    await assertAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("batches").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ───── Videos ─────
export const listVideosAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("videos")
      .select("*, courses(name), batches(name)")
      .order("class_date", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

const videoInput = z.object({
  title: z.string().min(1).max(200),
  video_url: z.string().url().max(500),
  course_id: z.string().uuid(),
  batch_id: z.string().uuid(),
  class_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const createVideo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => videoInput.parse(d))
  .handler(async ({ context, data }) => {
    await assertAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("videos").insert(data);
    if (error) throw new Error(error.message);
    // Notify assigned students
    const { data: students } = await supabaseAdmin
      .from("student_assignments")
      .select("student_id")
      .eq("course_id", data.course_id)
      .eq("batch_id", data.batch_id);
    if (students?.length) {
      await supabaseAdmin.from("notifications").insert(
        students.map((s) => ({
          user_id: s.student_id,
          title: "New recording uploaded",
          body: data.title,
        })),
      );
    }
    return { ok: true };
  });

export const updateVideo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => videoInput.extend({ id: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    await assertAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { id, ...rest } = data;
    const { error } = await supabaseAdmin.from("videos").update(rest).eq("id", id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteVideo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    await assertAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("videos").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

// ───── Watch counts ─────
export const getWatchCounts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: videos } = await supabaseAdmin
      .from("videos")
      .select("id, title, class_date, courses(name)")
      .order("class_date", { ascending: false });
    const { data: views } = await supabaseAdmin
      .from("video_views")
      .select("video_id, student_id, profiles!inner(full_name, student_id)");
    const grouped: Record<string, { student_id: string; full_name: string; sid: string; count: number }[]> = {};
    for (const v of views ?? []) {
      const list = (grouped[v.video_id] ||= []);
      const existing = list.find((x) => x.student_id === v.student_id);
      if (existing) existing.count += 1;
      else {
        // @ts-expect-error joined
        list.push({ student_id: v.student_id, full_name: v.profiles.full_name, sid: v.profiles.student_id, count: 1 });
      }
    }
    return (videos ?? []).map((v) => ({ ...v, watchers: grouped[v.id] ?? [] }));
  });
