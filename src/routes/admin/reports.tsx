import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { BarChart3, Download, PieChart, Trophy, Users } from "lucide-react";
import {
  Bar,
  BarChart,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  ResponsiveContainer,
} from "recharts";

import { PageHeader, Panel, StatCard, PerfPill } from "@/components/app/common";
import { Button } from "@/components/ui/button";
import { errorMessage, getReports, type AdminResultRow } from "@/lib/api";
import { pageHead } from "@/lib/brand";
import { fmtPct } from "@/lib/format";
import { downloadCsv } from "@/lib/files";
import { YEARS, yearName } from "@/lib/rules";

const COLORS = ["#4f46e5", "#10b981", "#f59e0b", "#ef4444"];

export const Route = createFileRoute("/admin/reports")({
  head: () =>
    pageHead(
      "Results & reports",
      "Year-wise, department-wise and assessment-wise performance with exportable reports.",
    ),
  component: ReportsPage,
});

function ReportsPage() {
  const { data } = useSuspenseQuery({ queryKey: ["admin", "reports"], queryFn: getReports });
  return (
    <>
      <PageHeader
        title="Results & reports"
        description="Filter and export performance data across years, departments and assessments."
        actions={
          <Button onClick={() => downloadCsv("results-report.csv", csvRows())}>
            <Download className="size-4" /> Export CSV
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Top performers" value={data.topPerformers.length} icon={Trophy} />
        <StatCard
          label="Pass rate"
          value={data.bands.find((b) => b.label === "Pass")?.count ?? 0}
          icon={Users}
          tone="success"
        />
        <StatCard
          label="Submissions"
          value={data.yearWise.reduce((t, y) => t + y.submissions, 0)}
          icon={BarChart3}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title="Year-wise results">
          <div className="-m-4 overflow-x-auto sm:-m-5">
            <table className="w-full min-w-[34rem] text-left text-sm">
              <thead className="border-b text-xs text-muted-foreground uppercase tracking-wider">
                <tr>
                  {["Year", "Students", "Submissions", "Average", "Pass rate"].map((h) => (
                    <th key={h} className="px-4 py-3 font-medium">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.yearWise.map((y) => (
                  <tr key={y.year} className="border-b last:border-0">
                    <td className="px-4 py-3 font-medium">{yearName(y.year)}</td>
                    <td className="px-4 py-3 tabular-nums">{y.submissions}</td>
                    <td className="px-4 py-3 tabular-nums">{y.submissions}</td>
                    <td className="px-4 py-3 font-semibold tabular-nums">{fmtPct(y.average)}</td>
                    <td className="px-4 py-3">
                      <PerfPill status={y.passRate >= 50 ? "Pass" : "Fail"} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel title="Performance distribution">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RechartsPieChart>
                <Pie
                  data={data.bands}
                  dataKey="count"
                  nameKey="label"
                  cx="50%"
                  cy="50%"
                  outerRadius={90}
                  fill="#8884d8"
                  label
                >
                  {data.bands.map((_, i) => (
                    <Cell key={`cell-${i}`} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
              </RechartsPieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 grid gap-2 text-xs text-muted-foreground">
            {data.bands.map((b) => (
              <div key={b.label} className="flex items-center gap-2">
                <span
                  className="size-3 rounded-full"
                  style={{
                    backgroundColor: COLORS[["Excellent", "Good", "Pass", "Fail"].indexOf(b.label)],
                  }}
                />
                <span>{b.label}</span>
                <span className="ml-auto tabular-nums">{b.count}</span>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <Panel title="Department-wise results">
        <div className="-m-4 overflow-x-auto sm:-m-5">
          <table className="w-full min-w-[44rem] text-left text-sm">
            <thead className="border-b text-xs text-muted-foreground uppercase tracking-wider">
              <tr>
                {["Department", "Submissions", "Average", "Pass rate"].map((h) => (
                  <th key={h} className="px-4 py-3 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.departmentWise.map((d) => (
                <tr key={d.label} className="border-b last:border-0">
                  <td className="px-4 py-3 font-medium">{d.label}</td>
                  <td className="px-4 py-3 tabular-nums">{d.submissions}</td>
                  <td className="px-4 py-3 font-semibold tabular-nums">{fmtPct(d.average)}</td>
                  <td className="px-4 py-3">
                    <PerfPill status={d.passRate >= 50 ? "Pass" : "Fail"} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title="Assessment-wise results">
        <div className="-m-4 overflow-x-auto sm:-m-5">
          <table className="w-full min-w-[44rem] text-left text-sm">
            <thead className="border-b text-xs text-muted-foreground uppercase tracking-wider">
              <tr>
                {["Assessment", "Year", "Submissions", "Average", "Pass rate"].map((h) => (
                  <th key={h} className="px-4 py-3 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.assessmentWise.map((a) => (
                <tr key={a.label} className="border-b last:border-0">
                  <td className="px-4 py-3 font-medium">{a.label}</td>
                  <td className="px-4 py-3 text-muted-foreground">{yearName(a.year)}</td>
                  <td className="px-4 py-3 tabular-nums">{a.submissions}</td>
                  <td className="px-4 py-3 font-semibold tabular-nums">{fmtPct(a.average)}</td>
                  <td className="px-4 py-3">
                    <PerfPill status={a.passRate >= 50 ? "Pass" : "Fail"} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel title="Top 10 performers">
        <div className="-m-4 overflow-x-auto sm:-m-5">
          <table className="w-full min-w-[44rem] text-left text-sm">
            <thead className="border-b text-xs text-muted-foreground uppercase tracking-wider">
              <tr>
                {["Rank", "Student", "Year", "Department", "Average score", "Tests"].map((h) => (
                  <th key={h} className="px-4 py-3 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.topPerformers.map((p) => (
                <tr key={p.studentId} className="border-b last:border-0">
                  <td className="px-4 py-3">
                    <span
                      className={`grid size-7 place-items-center rounded-full text-xs font-semibold ${p.rank <= 3 ? "bg-highlight text-foreground" : "bg-muted text-muted-foreground"}`}
                    >
                      {p.rank}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium">{p.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {p.year ? yearName(p.year) : "—"}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{p.department}</td>
                  <td className="px-4 py-3 font-semibold tabular-nums">{fmtPct(p.score)}</td>
                  <td className="px-4 py-3 tabular-nums">{p.tests}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );

  function csvRows(): (string | number)[][] {
    const rows: (string | number)[][] = [
      ["Year", "Department", "Assessment", "Submissions", "Average", "Pass rate"],
    ];
    for (const y of data.yearWise)
      rows.push([yearName(y.year), "", "", y.submissions, y.average, y.passRate]);
    for (const d of data.departmentWise)
      rows.push(["", d.label, "", d.submissions, d.average, d.passRate]);
    for (const a of data.assessmentWise)
      rows.push(["", "", a.label, a.submissions, a.average, a.passRate]);
    return rows;
  }
}
