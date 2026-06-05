import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// Resolves a username OR student_id to the auth email so the client can sign in.
export const resolveLoginEmail = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ identifier: z.string().min(1).max(120) }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const ident = data.identifier.trim();
    const { data: row, error } = await supabaseAdmin
      .from("profiles")
      .select("email, status")
      .or(`username.eq.${ident},student_id.eq.${ident}`)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!row) throw new Error("No account found for that username or Student ID");
    return { email: row.email, status: row.status };
  });

// Returns role + approval status + profile for the current user
export const getMe = createServerFn({ method: "GET" })
  .middleware([(await import("@/integrations/supabase/auth-middleware")).requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const [{ data: profile }, { data: roles }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
      supabase.from("user_roles").select("role").eq("user_id", userId),
    ]);
    const roleSet = (roles ?? []).map((r) => r.role);
    return {
      userId,
      profile,
      isAdmin: roleSet.includes("admin"),
      isStudent: roleSet.includes("student"),
    };
  });
