import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { AuthShell } from "@/components/auth-shell";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/auth/student-register")({ component: Page });

const schema = z.object({
  full_name: z.string().min(2).max(120),
  mobile: z.string().min(7).max(20),
  email: z.string().email(),
  student_id: z.string().min(2).max(40),
  username: z.string().min(3).max(40).regex(/^[a-zA-Z0-9_.-]+$/, "Letters, numbers, . _ - only"),
  password: z.string().min(8).max(72),
  confirm: z.string(),
}).refine((d) => d.password === d.confirm, { message: "Passwords don't match", path: ["confirm"] });

function Page() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    full_name: "", mobile: "", email: "", student_id: "", username: "", password: "", confirm: "",
  });

  function set<K extends keyof typeof form>(k: K, v: string) {
    setForm((f) => ({ ...f, [k]: v }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/student-login`,
          data: {
            full_name: form.full_name,
            mobile: form.mobile,
            student_id: form.student_id,
            username: form.username,
          },
        },
      });
      if (error) throw error;
      toast.success("Registration submitted! Your account is pending admin approval.");
      navigate({ to: "/auth/student-login" });
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Registration requires admin approval"
      footer={<>Already have an account? <Link to="/auth/student-login" className="font-medium text-brand hover:underline">Sign in</Link></>}
    >
      <form onSubmit={onSubmit} className="space-y-3">
        <div className="space-y-1.5">
          <Label>Full Name</Label>
          <Input value={form.full_name} onChange={(e) => set("full_name", e.target.value)} required maxLength={120} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>Mobile Number</Label>
            <Input value={form.mobile} onChange={(e) => set("mobile", e.target.value)} required maxLength={20} />
          </div>
          <div className="space-y-1.5">
            <Label>Student ID</Label>
            <Input value={form.student_id} onChange={(e) => set("student_id", e.target.value)} required maxLength={40} />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label>Email Address</Label>
          <Input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} required maxLength={120} />
        </div>
        <div className="space-y-1.5">
          <Label>Username</Label>
          <Input value={form.username} onChange={(e) => set("username", e.target.value)} required maxLength={40} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>Password</Label>
            <Input type="password" value={form.password} onChange={(e) => set("password", e.target.value)} required minLength={8} />
          </div>
          <div className="space-y-1.5">
            <Label>Confirm</Label>
            <Input type="password" value={form.confirm} onChange={(e) => set("confirm", e.target.value)} required minLength={8} />
          </div>
        </div>
        <Button type="submit" disabled={loading} className="w-full bg-brand text-white hover:bg-brand-light mt-2">
          {loading ? "Submitting…" : "Submit registration"}
        </Button>
      </form>
    </AuthShell>
  );
}
