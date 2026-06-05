import { Link, useRouterState } from "@tanstack/react-router";
import { LayoutDashboard, Users, BookOpen, Video, Activity, Bell, LogOut, GraduationCap, Calendar, MessageCircle } from "lucide-react";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarHeader, SidebarFooter, useSidebar,
} from "@/components/ui/sidebar";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";

type Item = { title: string; url: string; icon: any };

const adminItems: Item[] = [
  { title: "Dashboard", url: "/admin/dashboard", icon: LayoutDashboard },
  { title: "Students", url: "/admin/students", icon: Users },
  { title: "Courses & Batches", url: "/admin/courses", icon: BookOpen },
  { title: "Videos", url: "/admin/videos", icon: Video },
  { title: "Watch Counts", url: "/admin/watch-counts", icon: Activity },
  { title: "Notifications", url: "/admin/notifications", icon: Bell },
];

const studentItems: Item[] = [
  { title: "Dashboard", url: "/student/dashboard", icon: LayoutDashboard },
  { title: "Recorded Classes", url: "/student/classes", icon: Video },
  { title: "Class Calendar", url: "/student/calendar", icon: Calendar },
  { title: "Notifications", url: "/student/notifications", icon: Bell },
  { title: "Contact", url: "/student/contact", icon: MessageCircle },
];

export function AppSidebar({ role }: { role: "admin" | "student" }) {
  const items = role === "admin" ? adminItems : studentItems;
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const navigate = useNavigate();
  const qc = useQueryClient();

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth/student-login", replace: true });
  }

  return (
    <Sidebar collapsible="icon" className="border-r-0">
      <SidebarHeader className="border-b border-sidebar-border px-4 py-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
            <GraduationCap className="h-4 w-4" />
          </div>
          {!collapsed && (
            <div className="leading-tight">
              <div className="text-sm font-bold tracking-tight">RA Business School</div>
              <div className="text-[11px] uppercase tracking-wider opacity-70">{role === "admin" ? "Admin Panel" : "Student Portal"}</div>
            </div>
          )}
        </div>
      </SidebarHeader>
      <SidebarContent className="px-2 pt-4">
        <SidebarGroup>
          {!collapsed && <SidebarGroupLabel className="px-2 text-[11px] uppercase tracking-wider opacity-60">Main</SidebarGroupLabel>}
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((it) => {
                const active = pathname === it.url || pathname.startsWith(it.url + "/");
                return (
                  <SidebarMenuItem key={it.url}>
                    <SidebarMenuButton asChild isActive={active} className="h-10">
                      <Link to={it.url} className="flex items-center gap-3">
                        <it.icon className="h-4 w-4" />
                        {!collapsed && <span className="text-sm">{it.title}</span>}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border p-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={signOut} className="h-10">
              <LogOut className="h-4 w-4" />
              {!collapsed && <span>Sign out</span>}
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
