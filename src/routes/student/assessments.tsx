import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarClock, ClipboardList, Clock, FileQuestion, Lock, Play, Sigma } from "lucide-react";

import { EmptyState, PageHeader, StatusPill } from "@/components/app/common";
import { Button } from "@/components/ui/button";
import { listMyAssessments, type StudentAssessmentRow } from "@/lib/api";
import { pageHead } from "@/lib/brand";
import { fmtDateTime, fmtPct } from "@/lib/format";
import { toYear, YEARS, yearName, yearShort } from "@/lib/rules";
import type { Year } from "@/lib/types";

const STATUSES = ["all", "active", "upcoming", "completed", "expired"] as const;

export const Route = createFileRoute("/student/assessments")({
  validateSearch: (s: Record<string, unknown>): { year?: Year; status?: string } => {
    const y = toYear(s["year"]);
    const st = s["status"];
    return { ...(y ? { year: y } : {}), ...(typeof st === "string" ? { status: st } : {}) };
  },
  head: () =>
    pageHead(
      "Assessments",
      "Assessments assigned to your academic year, with their schedule and status.",
    ),
  component: AssessmentsPage,
});

function AssessmentsPage() {
  const { user } = Route.useRouteContext();
  const search = Route.useSearch();
  const year = search.year ?? user.year ?? 1;
  const status = STATUSES.find((s) => s === search.status) ?? "all";
  return (
    <>
      <PageHeader
        title="Assessments"
        description={`You are registered in ${yearShort(user.year)}, ${user.department}, Section ${user.section}.`}
      />

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Academic year">
        {YEARS.map((y) => (
          <Link
            key={y}
            from={Route.fullPath}
            to="."
            search={{ year: y }}
            role="tab"
            aria-selected={y === year}
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${y === year ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-accent"}`}
          >
            {y !== user.year ? <Lock className="size-3.5" /> : null}
            {yearName(y)}
          </Link>
        ))}
      </div>

      {year !== user.year ? (
        <div className="mt-6">
          <EmptyState
            icon={Lock}
            title={`${yearName(year)} assessments are locked`}
            description={`These are open only to ${yearName(year).toLowerCase()} students. You can attend assessments assigned to ${yearName(user.year ?? 1)}.`}
            action={
              <Button asChild variant="outline">
                <Link from={Route.fullPath} to="." search={{}}>
                  Go to my year
                </Link>
              </Button>
            }
          />
        </div>
      ) : (
        <>
          <div className="mt-4 flex flex-wrap gap-1.5" aria-label="Status filter">
            {STATUSES.map((s) => (
              <Link
                key={s}
                from={Route.fullPath}
                to="."
                search={(prev) => ({ ...prev, status: s })}
                className={`rounded-md px-3 py-1 text-sm capitalize ${s === status ? "bg-accent font-semibold text-accent-foreground" : "text-muted-foreground hover:bg-muted"}`}
              >
                {s}
              </Link>
            ))}
          </div>
          <AssessmentList year={year} status={status} />
        </>
      )}
    </>
  );
}

function AssessmentList({ year, status }: { year: Year; status: string }) {
  const { data } = useSuspenseQuery({
    queryKey: ["student", "assessments", year],
    queryFn: () => listMyAssessments(year),
  });
  const rows = status === "all" ? data : data.filter((r) => r.status === status);
  if (rows.length === 0) {
    return (
      <div className="mt-6">
        <EmptyState
          icon={ClipboardList}
          title="No assessments here"
          description="Nothing matches this filter for your academic year yet."
        />
      </div>
    );
  }
  return (
    <div className="mt-5 grid gap-4 lg:grid-cols-2">
      {rows.map((r) => (
        <AssessmentCard key={r.assessment.id} row={r} />
      ))}
    </div>
  );
}

function AssessmentCard({ row }: { row: StudentAssessmentRow }) {
  const a = row.assessment;
  const facts = [
    { icon: FileQuestion, label: "Questions", value: row.questionCount },
    { icon: Sigma, label: "Total marks", value: a.totalMarks },
    { icon: Clock, label: "Duration", value: `${a.durationMinutes} min` },
  ];
  return (
    <article className="flex flex-col rounded-xl border bg-card p-5 shadow-soft">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold leading-snug">{a.name}</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {yearName(a.year)}
            {a.department ? ` · ${a.department} only` : ""}
            {a.section ? ` · Section ${a.section}` : ""}
          </p>
        </div>
        <StatusPill status={row.status} />
      </div>
      <p className="mt-2 text-sm text-muted-foreground">{a.description}</p>
      <dl className="mt-4 grid grid-cols-3 gap-2">
        {facts.map((f) => (
          <div key={f.label} className="rounded-lg bg-muted/60 px-3 py-2">
            <dt className="flex items-center gap-1 text-[11px] text-muted-foreground">
              <f.icon className="size-3" />
              {f.label}
            </dt>
            <dd className="text-sm font-semibold tabular-nums">{f.value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 grid gap-1 text-xs text-muted-foreground">
        <p className="flex items-center gap-1.5">
          <CalendarClock className="size-3.5" /> Starts {fmtDateTime(a.startAt)}
        </p>
        <p className="flex items-center gap-1.5">
          <CalendarClock className="size-3.5" /> Ends {fmtDateTime(a.endAt)}
        </p>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-4">
        <p className="text-xs text-muted-foreground">
          Attempts {row.attemptsUsed} of {a.maxAttempts}
          {a.negativeMarks > 0 ? ` · −${a.negativeMarks} per wrong answer` : ""}
          {row.lastPercentage !== null ? ` · Last score ${fmtPct(row.lastPercentage)}` : ""}
        </p>
        <div className="flex gap-2">
          {row.lastResultId ? (
            <Button asChild variant="outline" size="sm">
              <Link to="/student/results/$resultId" params={{ resultId: row.lastResultId }}>
                View result
              </Link>
            </Button>
          ) : null}
          {row.status === "active" ? (
            <Button asChild size="sm">
              <Link to="/exam/$assessmentId" params={{ assessmentId: a.id }}>
                <Play className="size-4" />
                {row.inProgress ? "Resume Assessment" : "Start Assessment"}
              </Link>
            </Button>
          ) : !row.lastResultId ? (
            <Button size="sm" disabled>
              <Play className="size-4" />
              Start Assessment
            </Button>
          ) : null}
        </div>
      </div>
    </article>
  );
}
