import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, ClipboardList, PlayCircle, Users } from "lucide-react";

import { PageHeader, Panel, PerfPill, StatCard } from "@/components/app/common";
import { getAdminDashboard } from "@/lib/api";
import { pageHead } from "@/lib/brand";
import { fmtDateTime, fmtPct } from "@/lib/format";
import { yearName, yearShort } from "@/lib/rules";

export const Route = createFileRoute("/admin/")({
  head: () =>
    pageHead(
      "Admin dashboard",
      "Students, assessments, recent activity and top performers at a glance.",
    ),
  component: AdminDashboard,
});

function AdminDashboard() {
  const { data } = useSuspenseQuery({
    queryKey: ["admin", "dashboard"],
    queryFn: getAdminDashboard,
  });
  const t = data.totals;
  return (
    <>
      <PageHeader
        title="Admin dashboard"
        description="An overview of students, assessments and results."
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Registered students" value={t.students} icon={Users} />
        <StatCard
          label="Total assessments"
          value={t.assessments}
          icon={ClipboardList}
          tone="info"
        />
        <StatCard
          label="Completed assessments"
          value={t.completed}
          icon={CheckCircle2}
          tone="success"
          hint="Submitted attempts"
        />
        <StatCard label="Active assessments" value={t.active} icon={PlayCircle} tone="warning" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title="Recent assessment activity">
          <div className="-m-4 overflow-x-auto sm:-m-5">
            <table className="w-full min-w-[34rem] text-left text-sm">
              <thead className="border-b text-xs text-muted-foreground">
                <tr>
                  {["Student", "Assessment", "Submitted", "Score", "Status"].map((h) => (
                    <th key={h} className="px-4 py-3 font-medium">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.recent.map((r) => (
                  <tr key={r.result.id} className="border-b last:border-0">
                    <td className="px-4 py-2.5 font-medium">{r.studentName}</td>
                    <td className="px-4 py-2.5 text-muted-foreground">{r.assessmentName}</td>
                    <td className="px-4 py-2.5 text-muted-foreground">
                      {fmtDateTime(r.result.submittedAt)}
                    </td>
                    <td className="px-4 py-2.5 font-semibold tabular-nums">
                      {fmtPct(r.result.percentage)}
                    </td>
                    <td className="px-4 py-2.5">
                      <PerfPill status={r.result.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <div className="grid content-start gap-6">
          <Panel title="Students by academic year">
            <ul className="grid gap-3 text-sm">
              {data.yearStats.map((y) => (
                <li key={y.year} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                  <div className="min-w-0">
                    <p className="font-medium">{yearName(y.year)}</p>
                    <p className="text-xs text-muted-foreground">
                      {y.assessments} assessments · average {fmtPct(y.average)}
                    </p>
                  </div>
                  <span className="font-display text-xl font-semibold tabular-nums">
                    {y.students}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="Top performing students">
            <ol className="grid gap-2 text-sm">
              {data.topPerformers.map((p) => (
                <li
                  key={p.studentId}
                  className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3"
                >
                  <span className="grid size-7 place-items-center rounded-full bg-muted text-xs font-semibold">
                    {p.rank}
                  </span>
                  <span className="min-w-0 truncate">
                    {p.name}{" "}
                    <span className="text-xs text-muted-foreground">
                      · {yearShort(p.year)} {p.department}
                    </span>
                  </span>
                  <span className="font-semibold tabular-nums">{fmtPct(p.score)}</span>
                </li>
              ))}
            </ol>
          </Panel>
        </div>
      </div>
    </>
  );
}
