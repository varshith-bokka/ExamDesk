import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Clock, PlayCircle, RefreshCw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { PageHeader, Panel, StatCard, StatusPill } from "@/components/app/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  deleteAssessment,
  errorMessage,
  listAssessments,
  setPublished,
  type AdminAssessmentRow,
} from "@/lib/api";
import { pageHead } from "@/lib/brand";
import { fmtDateTime, fmtPct } from "@/lib/format";
import { yearName } from "@/lib/rules";

export const Route = createFileRoute("/admin/assessments")({
  head: () => pageHead("Assessments", "Create, edit, publish and manage all assessments."),
  component: AssessmentsPage,
});

function AssessmentsPage() {
  const { data } = useSuspenseQuery({
    queryKey: ["admin", "assessments"],
    queryFn: listAssessments,
  });
  const [query, setQuery] = useState("");
  const filtered = data.filter((r) =>
    r.assessment.name.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <PageHeader
        title="Assessments"
        description="Every paper across all academic years."
        actions={
          <div className="flex items-center gap-2">
            <Input
              placeholder="Search assessments"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-64"
            />
            <Button asChild size="sm">
              <Link to="/admin/assessments/new">
                Create assessment <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
              <RefreshCw className="size-4" />
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total assessments" value={data.length} icon={PlayCircle} />
        <StatCard
          label="Drafts"
          value={data.filter((r) => r.status === "draft").length}
          icon={Clock}
          tone="warning"
        />
        <StatCard
          label="Active"
          value={data.filter((r) => r.status === "active").length}
          icon={PlayCircle}
          tone="success"
        />
        <StatCard
          label="Expired"
          value={data.filter((r) => r.status === "expired").length}
          icon={Clock}
          tone="destructive"
        />
      </div>

      {filtered.length === 0 ? (
        <Panel>
          <p className="text-sm text-muted-foreground">No assessments match your search.</p>
        </Panel>
      ) : (
        <div className="mt-4 -m-4 overflow-x-auto sm:-m-5">
          <table className="w-full min-w-[52rem] text-left text-sm">
            <thead className="border-b text-xs text-muted-foreground uppercase tracking-wider">
              <tr>
                {["Assessment", "Year", "Status", "Questions", "Submissions", "Avg", "Actions"].map(
                  (h) => (
                    <th key={h} className="px-4 py-3 font-medium">
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.assessment.id} className="border-b last:border-0">
                  <td className="px-4 py-3 font-medium">{r.assessment.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{yearName(r.assessment.year)}</td>
                  <td className="px-4 py-3">
                    <StatusPill status={r.status} />
                  </td>
                  <td className="px-4 py-3 tabular-nums">{r.questionCount}</td>
                  <td className="px-4 py-3 tabular-nums">{r.submissions}</td>
                  <td className="px-4 py-3 font-semibold tabular-nums">
                    {r.average > 0 ? fmtPct(r.average) : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <Button asChild variant="outline" size="sm">
                        <Link
                          to="/admin/assessments/$assessmentId"
                          params={{ assessmentId: r.assessment.id }}
                        >
                          View
                        </Link>
                      </Button>
                      <Button asChild variant="outline" size="sm">
                        <Link
                          to="/admin/assessments/$assessmentId/edit"
                          params={{ assessmentId: r.assessment.id }}
                        >
                          Edit
                        </Link>
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => togglePublished(r.assessment.id, r.assessment.published)}
                        disabled={r.status === "draft" && r.questionCount === 0}
                      >
                        {r.assessment.published ? "Unpublish" : "Publish"}
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => removeAssessment(r.assessment.id)}
                      >
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );

  async function togglePublished(id: string, published: boolean) {
    try {
      await setPublished(id, !published);
      toast.success(`Assessment ${published ? "unpublished" : "published"}`);
      window.location.reload();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  async function removeAssessment(id: string) {
    if (
      !window.confirm(
        "Delete this assessment? This removes its questions, attempts and results too.",
      )
    )
      return;
    try {
      await deleteAssessment(id);
      toast.success("Assessment deleted");
      window.location.reload();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }
}
