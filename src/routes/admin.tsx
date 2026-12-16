import { createFileRoute, Outlet } from "@tanstack/react-router";
import { LayoutDashboard } from "lucide-react";
import { useEffect } from "react";

import { DashboardShell, type NavItem } from "@/components/app/shell";
import { requireRole } from "@/lib/auth";

const NAV: NavItem[] = [{ to: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true }];

export const Route = createFileRoute("/admin")({
  ssr: false,
  beforeLoad: () => requireRole("admin"),
  component: AdminLayout,
});

function AdminLayout() {
  const { user } = Route.useRouteContext();
  useEffect(() => {
    document.documentElement.classList.add("theme-admin");
    return () => document.documentElement.classList.remove("theme-admin");
  }, []);
  return (
    <DashboardShell nav={NAV} user={user} roleLabel="Administrator">
      <Outlet />
    </DashboardShell>
  );
}
