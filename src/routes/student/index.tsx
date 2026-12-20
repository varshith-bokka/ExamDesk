import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Lock,
  PlayCircle,
  Target,
  Trophy,
} from "lucide-react";

import { PageHeader, Panel, StatCard, StatusPill } from "@/components/app/common";
import { Button } from "@/components/ui/button";
import { getStudentHome } from "@/lib/api";
import { pageHead } from "@/lib/brand";
import { fmtDateTime, fmtPct } from "@/lib/format";
import { YEARS, yearName, yearShort } from "@/lib/rules";

export const Route = createFileRoute("/student/")({
  head: () =>
    pageHead(
      "Student home",
      "Top performers, your academic year assessments and what is coming up next.",
    ),
  component: StudentHome,
});

function StudentHome() {
  const { data } = useSuspenseQuery({ queryKey: ["student", "home"], queryFn: getStudentHome });
  const { user, stats } = data;
  return (
    <>
      <PageHeader
        title={`Hello, ${user.name.split(" ")[0] ?? user.name}`}
        description={`${yearShort(user.year)} · ${user.department} · Section ${user.section} · Roll no. ${user.rollNumber}`}
        actions={
          <Button asChild>
            <Link to="/student/assessments">
              View assessments <ArrowRight className="size-4" />
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Active now"
          value={stats.active}
          icon={PlayCircle}
          tone="success"
          hint="Ready for you to attempt"
        />
        <StatCard
          label="Upcoming"
          value={stats.upcoming}
          icon={CalendarClock}
          tone="info"
          hint="Scheduled for your year"
        />
        <StatCard
          label="Completed"
          value={stats.completed}
          icon={CheckCircle2}
          hint="Assessments you have submitted"
        />
        <StatCard
          label="Average score"
          value={fmtPct(stats.average)}
          icon={Target}
          tone="warning"
          hint={data.myRank ? `College rank #${data.myRank}` : "Take a test to get ranked"}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Panel title="Top 10 performers" description="Ranked by average score across assessments">
          <div className="-mx-4 overflow-x-auto sm:-mx-5">
            <table className="w-full min-w-[30rem] text-left text-sm">
              <thead className="text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-2 font-medium sm:px-5">Rank</th>
                  <th className="px-2 py-2 font-medium">Student</th>
                  <th className="px-2 py-2 font-medium">Year</th>
                  <th className="px-2 py-2 font-medium">Department</th>
                  <th className="px-4 py-2 text-right font-medium sm:px-5">Score</th>
                </tr>
              </thead>
              <tbody>
                {data.topPerformers.map((p) => (
                  <tr
                    key={p.studentId}
                    className={p.studentId === user.id ? "border-t bg-accent/60" : "border-t"}
                  >
                    <td className="px-4 py-2.5 sm:px-5">
                      <span
                        className={`grid size-7 place-items-center rounded-full text-xs font-semibold ${p.rank <= 3 ? "bg-highlight text-foreground" : "bg-muted text-muted-foreground"}`}
                      >
                        {p.rank}
                      </span>
                    </td>
                    <td className="px-2 py-2.5 font-medium">
                      {p.name}
                      {p.studentId === user.id ? (
                        <span className="ml-2 text-xs font-normal text-primary">You</span>
                      ) : null}
                    </td>
                    <td className="px-2 py-2.5 text-muted-foreground">{yearShort(p.year)}</td>
                    <td className="px-2 py-2.5 text-muted-foreground">{p.department}</td>
                    <td className="px-4 py-2.5 text-right font-semibold tabular-nums sm:px-5">
                      {fmtPct(p.score)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <div className="grid content-start gap-6">
          <Panel title="Academic year assessments" description="You can open only your own year">
            <div className="grid grid-cols-2 gap-3">
              {YEARS.map((y) =>
                y === user.year ? (
                  <Link
                    key={y}
                    to="/student/assessments"
                    search={{ year: y }}
                    className="rounded-lg border-2 border-primary bg-accent p-3 transition-colors hover:bg-accent/70"
                  >
                    <p className="font-display text-2xl font-semibold text-primary">{y}</p>
                    <p className="text-sm font-semibold">{yearName(y)}</p>
                    <p className="mt-1 flex items-center gap-1 text-xs text-accent-foreground">
                      Open <ArrowRight className="size-3" />
                    </p>
                  </Link>
                ) : (
                  <div key={y} className="rounded-lg border bg-muted/50 p-3 text-muted-foreground">
                    <p className="font-display text-2xl font-semibold">{y}</p>
                    <p className="text-sm font-semibold">{yearName(y)}</p>
                    <p className="mt-1 flex items-center gap-1 text-xs">
                      <Lock className="size-3" /> Not your year
                    </p>
                  </div>
                ),
              )}
            </div>
          </Panel>

          <Panel title="Next up" action={<Trophy className="size-4 text-muted-foreground" />}>
            {data.next.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nothing scheduled right now. Check back soon.
              </p>
            ) : (
              <ul className="grid gap-3">
                {data.next.map((n) => (
                  <li
                    key={n.assessment.id}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{n.assessment.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {n.status === "active"
                          ? `Closes ${fmtDateTime(n.assessment.endAt)}`
                          : `Opens ${fmtDateTime(n.assessment.startAt)}`}
                      </p>
                    </div>
                    <StatusPill status={n.status} />
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
