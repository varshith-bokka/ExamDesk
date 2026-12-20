import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Check, Lock, X } from "lucide-react";

import { EmptyState, PageHeader, PageLoader, Panel, PerfPill } from "@/components/app/common";
import { Button } from "@/components/ui/button";
import { errorMessage, getMyResult } from "@/lib/api";
import { pageHead } from "@/lib/brand";
import { fmtDateTime, fmtPct } from "@/lib/format";

export const Route = createFileRoute("/student/results/$resultId")({
  head: () => pageHead("Result details", "Your score and answer breakdown for this assessment."),
  component: ResultPage,
});

const REASON = {
  manual: "Submitted by you",
  timeout: "Submitted automatically when time ran out",
  violations: "Submitted automatically after the warning limit was reached",
};

function ResultPage() {
  const { resultId } = Route.useParams();
  const q = useQuery({
    queryKey: ["student", "result", resultId],
    queryFn: () => getMyResult(resultId),
    retry: false,
  });
  if (q.isPending) return <PageLoader />;
  if (q.isError) {
    return (
      <EmptyState
        icon={Lock}
        title="This result is not available"
        description={errorMessage(q.error)}
        action={
          <Button asChild>
            <Link to="/student/results">Back to my results</Link>
          </Button>
        }
      />
    );
  }
  const { result: r, review } = q.data;
  const rows: [string, string | number][] = [
    ["Student name", q.data.studentName],
    ["Assessment name", q.data.assessmentName],
    ["Total questions", r.totalQuestions],
    ["Attempted questions", r.attempted],
    ["Correct answers", r.correct],
    ["Incorrect answers", r.incorrect],
    ["Unanswered questions", r.unanswered],
    ["Total marks", r.totalMarks],
    ["Obtained marks", r.obtainedMarks],
    ["Percentage", fmtPct(r.percentage)],
  ];
  return (
    <>
      <PageHeader
        title={q.data.assessmentName}
        description={`Submitted ${fmtDateTime(r.submittedAt)}${q.data.submitReason ? ` · ${REASON[q.data.submitReason]}` : ""}`}
        actions={
          <Button asChild variant="outline">
            <Link to="/student/results">
              <ArrowLeft className="size-4" /> All results
            </Link>
          </Button>
        }
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="grid content-start gap-6">
          <div className="rounded-xl border bg-primary p-6 text-primary-foreground shadow-soft">
            <p className="text-sm text-primary-foreground/80">Your score</p>
            <p className="mt-1 font-display text-6xl font-semibold tabular-nums">
              {fmtPct(r.percentage)}
            </p>
            <p className="mt-2 text-sm text-primary-foreground/85">
              {r.obtainedMarks} of {r.totalMarks} marks
            </p>
            <div className="mt-4 flex items-center gap-2 rounded-lg bg-primary-foreground/10 px-3 py-2 text-sm">
              Performance status{" "}
              <span className="ml-auto rounded-full bg-card px-1 py-0.5">
                <PerfPill status={r.status} />
              </span>
            </div>
          </div>
          <Panel title="Summary">
            <dl className="grid gap-2 text-sm">
              {rows.map(([k, v]) => (
                <div
                  key={k}
                  className="flex items-center justify-between gap-3 border-b pb-2 last:border-0 last:pb-0"
                >
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="text-right font-medium tabular-nums">{v}</dd>
                </div>
              ))}
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Performance status</dt>
                <dd>
                  <PerfPill status={r.status} />
                </dd>
              </div>
            </dl>
            {q.data.negativeMarks > 0 ? (
              <p className="mt-3 text-xs text-muted-foreground">
                Negative marking: {q.data.negativeMarks} mark(s) deducted per wrong answer.
              </p>
            ) : null}
            {q.data.violations > 0 ? (
              <p className="mt-1 text-xs text-muted-foreground">
                {q.data.violations} proctoring warning(s) were recorded during this attempt.
              </p>
            ) : null}
          </Panel>
        </div>

        <Panel
          title="Answer review"
          {...(review
            ? { description: "Your answer and the correct answer for each question" }
            : {})}
        >
          {review ? (
            <ol className="grid gap-4">
              {review.map((item, i) => (
                <li key={i} className="rounded-lg border p-4">
                  <p className="text-sm font-medium">
                    {i + 1}. {item.text}
                  </p>
                  <ul className="mt-3 grid gap-1.5 text-sm">
                    {item.options.map((o, oi) => {
                      const correct = oi === item.correctIndex;
                      const chosen = oi === item.chosen;
                      return (
                        <li
                          key={oi}
                          className={`flex items-center gap-2 rounded-md px-3 py-1.5 ${correct ? "bg-success/12 text-success" : chosen ? "bg-destructive/10 text-destructive" : "bg-muted/50"}`}
                        >
                          {correct ? (
                            <Check className="size-4 shrink-0" />
                          ) : chosen ? (
                            <X className="size-4 shrink-0" />
                          ) : (
                            <span className="size-4 shrink-0" />
                          )}
                          <span className="min-w-0">{o}</span>
                          {chosen ? (
                            <span className="ml-auto shrink-0 text-xs font-medium">
                              Your answer
                            </span>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                  {item.chosen === null ? (
                    <p className="mt-2 text-xs text-muted-foreground">Not answered</p>
                  ) : null}
                </li>
              ))}
            </ol>
          ) : (
            <p className="flex items-start gap-2 text-sm text-muted-foreground">
              <Lock className="mt-0.5 size-4 shrink-0" /> Correct answers are shown once the
              assessment closes or you have used all your attempts.
            </p>
          )}
        </Panel>
      </div>
    </>
  );
}
