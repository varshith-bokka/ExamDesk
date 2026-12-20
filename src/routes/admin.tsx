import { createFileRoute, Outlet } from "@tanstack/react-router";
import {
  LayoutDashboard,
  List,
  Users,
  ShieldAlert,
  BarChart3,
  Settings,
  Clock,
  CalendarRange,
  FileText,
} from "lucide-react";
import { useEffect } from "react";

import { DashboardShell, type NavItem } from "@/components/app/shell";
import { requireRole } from "@/lib/auth";

const NAV: NavItem[] = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/admin/assessments", label: "Assessments", icon: FileText },
  { to: "/admin/students", label: "Manage Students", icon: Users },
  { to: "/admin/academic-years", label: "Manage Academic Years", icon: CalendarRange },
  { to: "/admin/reports", label: "Results", icon: BarChart3 },
  { to: "/admin/proctoring", label: "Proctoring Logs", icon: ShieldAlert },
  { to: "/admin/profile", label: "Admin Profile", icon: List },
  { to: "/admin/settings", label: "Settings", icon: Settings },
];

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
