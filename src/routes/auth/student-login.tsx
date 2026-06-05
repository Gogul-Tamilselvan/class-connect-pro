import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { AuthShell } from "@/components/auth-shell";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { resolveLoginEmail, getMe } from "@/lib/auth.functions";
import { toast } from "sonner";

export const Route = createFileRoute("/auth/student-login")({ component: Page });

function Page() {
  const navigate = useNavigate();
  const resolve = useServerFn(resolveLoginEmail);
  const me = useServerFn(getMe);
  const [identifier, setIdent] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const { email, status } = await resolve({ data: { identifier } });
      if (status !== "approved") {
        toast.error("Your account is " + status + ". Please wait for admin approval.");
        setLoading(false);
        return;
      }
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      const info = await me();
      if (info.isAdmin) navigate({ to: "/admin/dashboard" });
      else navigate({ to: "/student/dashboard" });
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to access your recorded classes"
      footer={
        <>
          Don't have an account?{" "}
          <Link to="/auth/student-register" className="font-medium text-brand hover:underline">
            Register
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="ident">Username or Student ID</Label>
          <Input id="ident" required value={identifier} onChange={(e) => setIdent(e.target.value)} maxLength={120} />
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="pw">Password</Label>
            <Link to="/auth/forgot-password" className="text-xs text-muted-foreground hover:text-brand">
              Forgot password?
            </Link>
          </div>
          <Input id="pw" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <Button type="submit" disabled={loading} className="w-full bg-brand text-white hover:bg-brand-light">
          {loading ? "Signing in…" : "Sign in"}
        </Button>
        <div className="text-center text-xs">
          <Link to="/auth/admin-login" className="text-muted-foreground hover:text-brand">
            Admin login →
          </Link>
        </div>
      </form>
    </AuthShell>
  );
}
