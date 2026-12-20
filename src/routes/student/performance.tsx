import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Award, BarChart3, CheckCircle2, Target, TrendingUp } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";

import { EmptyState, PageHeader, Panel, PerfPill, StatCard } from "@/components/app/common";
import { Button } from "@/components/ui/button";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { getMyPerformance } from "@/lib/api";
import { pageHead } from "@/lib/brand";
import { fmtDate, fmtPct } from "@/lib/format";

export const Route = createFileRoute("/student/performance")({
  head: () =>
    pageHead("My performance", "Your assessment history, averages and progress over time."),
  component: PerformancePage,
});

function PerformancePage() {
  const { data } = useSuspenseQuery({
    queryKey: ["student", "performance"],
    queryFn: getMyPerformance,
  });
  if (data.history.length === 0) {
    return (
      <>
        <PageHeader title="My performance" />
        <EmptyState
          icon={BarChart3}
          title="No history yet"
          description="Your progress charts appear after your first submitted assessment."
          action={
            <Button asChild>
              <Link to="/student/assessments">Go to assessments</Link>
            </Button>
          }
        />
      </>
    );
  }
  const chart = data.history.map((h, i) => ({
    label: `Test ${i + 1}`,
    name: h.assessmentName,
    percentage: h.result.percentage,
    correct: h.result.correct,
    incorrect: h.result.incorrect,
    unanswered: h.result.unanswered,
  }));
  return (
    <>
      <PageHeader
        title="My performance"
        description="How you have done across every assessment so far."
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Average score" value={fmtPct(data.average)} icon={Target} />
        <StatCard label="Best score" value={fmtPct(data.best)} icon={Award} tone="success" />
        <StatCard
          label="Passed"
          value={`${data.passed} / ${data.history.length}`}
          icon={CheckCircle2}
          tone="info"
        />
        <StatCard
          label="Rank in your year"
          value={data.yearRank ? `#${data.yearRank}` : "—"}
          icon={TrendingUp}
          tone="warning"
          hint={
            data.rank ? `College rank #${data.rank} · ${data.yearSize} ranked in your year` : ""
          }
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Panel title="Score progress" description="Percentage in each assessment, oldest first">
          <ChartContainer
            config={{ percentage: { label: "Score %", color: "var(--chart-1)" } }}
            className="aspect-auto h-64 w-full"
          >
            <LineChart data={chart} margin={{ left: 0, right: 12, top: 8 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} />
              <YAxis domain={[0, 100]} width={32} tickLine={false} axisLine={false} />
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    labelFormatter={(_, p) => String(p[0]?.payload?.name ?? "")}
                  />
                }
              />
              <Line
                type="monotone"
                dataKey="percentage"
                stroke="var(--color-percentage)"
                strokeWidth={2.5}
                dot={{ r: 4 }}
              />
            </LineChart>
          </ChartContainer>
        </Panel>
        <Panel title="Answer breakdown" description="Correct, incorrect and unanswered questions">
          <ChartContainer
            config={{
              correct: { label: "Correct", color: "var(--chart-2)" },
              incorrect: { label: "Incorrect", color: "var(--chart-4)" },
              unanswered: { label: "Unanswered", color: "var(--chart-3)" },
            }}
            className="aspect-auto h-64 w-full"
          >
            <BarChart data={chart} margin={{ left: 0, right: 12, top: 8 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} />
              <YAxis width={32} allowDecimals={false} tickLine={false} axisLine={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar dataKey="correct" stackId="a" fill="var(--color-correct)" />
              <Bar dataKey="incorrect" stackId="a" fill="var(--color-incorrect)" />
              <Bar
                dataKey="unanswered"
                stackId="a"
                fill="var(--color-unanswered)"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ChartContainer>
        </Panel>
      </div>

      <Panel title="Assessment history" className="mt-6">
        <div className="-m-4 overflow-x-auto sm:-m-5">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="border-b text-xs text-muted-foreground">
              <tr>
                {["#", "Assessment", "Date", "Marks", "Percentage", "Status"].map((h) => (
                  <th key={h} className="px-4 py-3 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.history.map((h, i) => (
                <tr key={h.result.id} className="border-b last:border-0">
                  <td className="px-4 py-3 text-muted-foreground">{i + 1}</td>
                  <td className="px-4 py-3 font-medium">
                    <Link
                      to="/student/results/$resultId"
                      params={{ resultId: h.result.id }}
                      className="hover:text-primary hover:underline"
                    >
                      {h.assessmentName}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {fmtDate(h.result.submittedAt)}
                  </td>
                  <td className="px-4 py-3 tabular-nums">
                    {h.result.obtainedMarks} / {h.result.totalMarks}
                  </td>
                  <td className="px-4 py-3 font-semibold tabular-nums">
                    {fmtPct(h.result.percentage)}
                  </td>
                  <td className="px-4 py-3">
                    <PerfPill status={h.result.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </>
  );
}
