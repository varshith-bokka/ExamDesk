import { createFileRoute, Outlet } from "@tanstack/react-router";
import { BarChart3, CalendarRange, ClipboardList, Home, Trophy, UserRound } from "lucide-react";

import { DashboardShell, type NavItem } from "@/components/app/shell";
import { requireRole } from "@/lib/auth";

const NAV: NavItem[] = [
  { to: "/student", label: "Dashboard", icon: Home, exact: true },
  { to: "/student/academic-year", label: "Academic Year", icon: CalendarRange },
  { to: "/student/assessments", label: "Assessments", icon: ClipboardList },
  { to: "/student/results", label: "Results", icon: Trophy },
  { to: "/student/performance", label: "Performance", icon: BarChart3 },
  { to: "/student/profile", label: "My Profile", icon: UserRound },
];

export const Route = createFileRoute("/student")({
  ssr: false,
  beforeLoad: () => requireRole("student"),
  component: StudentLayout,
});

function StudentLayout() {
  const { user } = Route.useRouteContext();
  return (
    <DashboardShell nav={NAV} user={user} roleLabel="Student">
      <Outlet />
    </DashboardShell>
  );
}
