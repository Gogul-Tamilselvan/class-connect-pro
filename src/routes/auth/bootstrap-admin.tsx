import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { AuthShell } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { claimFirstAdmin } from "@/lib/bootstrap.functions";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/auth/bootstrap-admin")({ component: Page });

function Page() {
  const navigate = useNavigate();
  const claim = useServerFn(claimFirstAdmin);
  const [loading, setLoading] = useState(false);

  async function run() {
    setLoading(true);
    try {
      const { data } = await supabase.auth.getUser();
      if (!data.user) throw new Error("Please sign in (as a student) first, then return to this page.");
      await claim();
      toast.success("You are now an admin!");
      navigate({ to: "/admin/dashboard" });
    } catch (e) {
      toast.error((e as Error).message);
    } finally { setLoading(false); }
  }

  return (
    <AuthShell title="Bootstrap admin" subtitle="One-time setup — claim the admin role">
      <div className="space-y-4 text-sm text-muted-foreground">
        <p>If this institute has no admin yet, this page promotes your currently signed-in account to administrator.</p>
        <ol className="list-decimal space-y-1 pl-5">
          <li>Register a student account first</li>
          <li>Sign in</li>
          <li>Come back here and click below</li>
        </ol>
        <Button onClick={run} disabled={loading} className="w-full bg-brand text-white hover:bg-brand-light">
          {loading ? "Working…" : "Claim admin role"}
        </Button>
      </div>
    </AuthShell>
  );
}
