import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarRange, Users, ClipboardList, BarChart3 } from "lucide-react";

import { PageHeader, Panel, StatCard, StatusPill } from "@/components/app/common";
import { Button } from "@/components/ui/button";
import { getYearOverview } from "@/lib/api";
import { pageHead } from "@/lib/brand";
import { fmtPct } from "@/lib/format";
import { yearName, yearShort } from "@/lib/rules";

export const Route = createFileRoute("/admin/academic-years")({
  head: () =>
    pageHead("Academic years", "Student counts, assessments and average results per year."),
  component: AcademicYearsPage,
});

function AcademicYearsPage() {
  const { data } = useSuspenseQuery({
    queryKey: ["admin", "academic-years"],
    queryFn: getYearOverview,
  });
  return (
    <>
      <PageHeader
        title="Academic years"
        description="Overview of students, assessments and results for each year."
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {data.map((y) => (
          <StatCard
            key={y.year}
            label={yearName(y.year)}
            value={y.students}
            icon={Users}
            hint={`${y.activeStudents} active · ${y.assessments} assessments`}
          />
        ))}
      </div>
      <div className="mt-6 grid gap-6">
        {data.map((y) => (
          <Panel key={y.year}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 sm:px-5">
              <div className="min-w-0">
                <h2 className="text-base font-semibold">{yearName(y.year)}</h2>
                <p className="text-xs text-muted-foreground">
                  {y.departments.map((d) => `${d.department}: ${d.count}`).join(" · ") ||
                    "No departments"}
                </p>
              </div>
              <div className="text-right">
                <span className="font-display text-2xl font-semibold tabular-nums">
                  {y.average > 0 ? fmtPct(y.average) : "—"}
                </span>
                <p className="text-xs text-muted-foreground">Average score</p>
              </div>
            </div>
            <div className="p-4 sm:p-5 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg border bg-card p-3">
                <p className="text-xs text-muted-foreground">Students</p>
                <p className="font-display text-xl font-semibold tabular-nums">{y.students}</p>
                <p className="text-xs text-success">{y.activeStudents} active</p>
              </div>
              <div className="rounded-lg border bg-card p-3">
                <p className="text-xs text-muted-foreground">Assessments</p>
                <p className="font-display text-xl font-semibold tabular-nums">
                  {y.assessments.length}
                </p>
                <p className="text-xs text-muted-foreground">{y.submissions} submissions</p>
              </div>
            </div>
            <div className="p-4 sm:p-5 -m-2 overflow-x-auto">
              <table className="w-full min-w-[28rem] text-left text-sm">
                <thead className="border-b text-xs text-muted-foreground uppercase tracking-wider">
                  <tr>
                    {["Assessment", "Status"].map((h) => (
                      <th key={h} className="px-2 py-2 font-medium">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {y.assessments.map((a) => (
                    <tr key={a.id} className="border-b last:border-0">
                      <td className="px-2 py-2 font-medium">{a.name}</td>
                      <td className="px-2 py-2">
                        <StatusPill status={a.status} />
                      </td>
                    </tr>
                  ))}
                  {y.assessments.length === 0 && (
                    <tr>
                      <td
                        colSpan={2}
                        className="px-2 py-4 text-center text-muted-foreground text-sm"
                      >
                        No assessments
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Panel>
        ))}
      </div>
    </>
  );
}
