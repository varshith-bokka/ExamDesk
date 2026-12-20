import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Trophy } from "lucide-react";

import { EmptyState, PageHeader, Panel, PerfPill } from "@/components/app/common";
import { Button } from "@/components/ui/button";
import { listMyResults } from "@/lib/api";
import { pageHead } from "@/lib/brand";
import { fmtDateTime, fmtPct } from "@/lib/format";

export const Route = createFileRoute("/student/results/")({
  head: () => pageHead("My results", "Scores for every assessment you have submitted."),
  component: ResultsPage,
});

function ResultsPage() {
  const { data } = useSuspenseQuery({ queryKey: ["student", "results"], queryFn: listMyResults });
  return (
    <>
      <PageHeader
        title="My results"
        description="Only you and the examination cell can see these."
      />
      {data.length === 0 ? (
        <EmptyState
          icon={Trophy}
          title="No results yet"
          description="Submit an assessment and your score will appear here straight away."
          action={
            <Button asChild>
              <Link to="/student/assessments">Go to assessments</Link>
            </Button>
          }
        />
      ) : (
        <Panel>
          <div className="-m-4 overflow-x-auto sm:-m-5">
            <table className="w-full min-w-[44rem] text-left text-sm">
              <thead className="border-b text-xs text-muted-foreground">
                <tr>
                  {["Assessment", "Submitted", "Correct", "Marks", "Percentage", "Status", ""].map(
                    (h) => (
                      <th key={h} className="px-4 py-3 font-medium">
                        {h}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {data.map(({ result: r, assessmentName }) => (
                  <tr key={r.id} className="border-b last:border-0">
                    <td className="px-4 py-3 font-medium">{assessmentName}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {fmtDateTime(r.submittedAt)}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {r.correct} / {r.totalQuestions}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {r.obtainedMarks} / {r.totalMarks}
                    </td>
                    <td className="px-4 py-3 font-semibold tabular-nums">{fmtPct(r.percentage)}</td>
                    <td className="px-4 py-3">
                      <PerfPill status={r.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button asChild variant="outline" size="sm">
                        <Link to="/student/results/$resultId" params={{ resultId: r.id }}>
                          Details
                        </Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}
    </>
  );
}
