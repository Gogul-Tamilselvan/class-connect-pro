import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { queryOptions, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { getMe } from "@/lib/auth.functions";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";

const meQuery = queryOptions({ queryKey: ["me"], queryFn: () => getMe() });

export const Route = createFileRoute("/_authenticated/student")({
  loader: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    if (!me.isStudent) throw redirect({ to: "/auth/student-login" });
    if (me.profile?.status !== "approved") throw redirect({ to: "/auth/pending" as any });
    return me;
  },
  component: StudentLayout,
  errorComponent: ({ error }) => <div className="p-8 text-sm">{error.message}</div>,
});

function StudentLayout() {
  const { data: me } = useSuspenseQuery(meQuery);
  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar role="student" />
        <div className="flex flex-1 flex-col">
          <header className="flex h-14 items-center gap-3 border-b border-border bg-card px-4">
            <SidebarTrigger />
            <div className="flex-1" />
            <div className="text-sm">
              <span className="text-muted-foreground">Signed in as</span>{" "}
              <span className="font-medium">{me.profile?.full_name}</span>
            </div>
          </header>
          <main className="flex-1 p-6 md:p-8"><Outlet /></main>
        </div>
      </div>
    </SidebarProvider>
  );
}
