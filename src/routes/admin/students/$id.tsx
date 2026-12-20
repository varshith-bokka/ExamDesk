import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, User, Trophy, Clock, Target } from "lucide-react";
import { toast } from "sonner";

import { PageHeader, Panel, StatCard, PerfPill } from "@/components/app/common";
import { Button } from "@/components/ui/button";
import { errorMessage, getStudentDetail, setStudentActive } from "@/lib/api";
import { pageHead } from "@/lib/brand";
import { fmtDateTime, fmtPct } from "@/lib/format";
import { yearShort } from "@/lib/rules";

export const Route = createFileRoute("/admin/students/$id")({
  head: () => pageHead("Student details", "View a student's profile and assessment results."),
  component: StudentDetailPage,
});

function StudentDetailPage() {
  const { id } = Route.useParams();
  const { data } = useSuspenseQuery({
    queryKey: ["admin", "student", id],
    queryFn: () => getStudentDetail(id),
  });
  const s = data.student;
  return (
    <>
      <PageHeader
        title={s.name}
        description={`${s.email} · Roll no. ${s.rollNumber} · ${yearShort(s.year)} · ${s.department}, Section ${s.section}`}
        actions={
          <div className="flex items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to="/admin/students">
                <ArrowLeft className="size-4" /> Back
              </Link>
            </Button>
            <Button size="sm" onClick={() => toggleActive(!s.active)}>
              {s.active ? "Deactivate" : "Activate"}
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-4">
        <StatCard label="Tests taken" value={data.results.length} icon={Trophy} />
        <StatCard label="Average score" value={fmtPct(data.average)} icon={Target} />
        <StatCard label="College rank" value={data.rank ? `#${data.rank}` : "—"} icon={User} />
        <StatCard
          label="Account"
          value={s.active ? "Active" : "Inactive"}
          icon={Clock}
          tone={s.active ? "success" : "destructive"}
        />
      </div>

      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
        <Panel>
          <div className="flex items-center gap-4 mb-6">
            <span className="grid size-16 shrink-0 place-items-center rounded-full bg-primary font-display text-xl font-semibold text-primary-foreground">
              {s.name
                .split(" ")
                .map((n) => n[0])
                .join("")
                .toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="text-lg font-semibold">{s.name}</p>
              <p className="text-sm text-muted-foreground">{s.email}</p>
            </div>
          </div>
          <dl className="grid gap-2 text-sm">
            <div className="flex justify-between gap-3 border-b pb-2 last:border-0">
              <dt className="text-muted-foreground">Roll number</dt>
              <dd className="font-medium tabular-nums">{s.rollNumber}</dd>
            </div>
            <div className="flex justify-between gap-3 border-b pb-2 last:border-0">
              <dt className="text-muted-foreground">Academic year</dt>
              <dd className="font-medium">{yearShort(s.year)}</dd>
            </div>
            <div className="flex justify-between gap-3 border-b pb-2 last:border-0">
              <dt className="text-muted-foreground">Department</dt>
              <dd className="font-medium">{s.department}</dd>
            </div>
            <div className="flex justify-between gap-3 border-b pb-2 last:border-0">
              <dt className="text-muted-foreground">Section</dt>
              <dd className="font-medium">Section {s.section}</dd>
            </div>
            <div className="flex justify-between gap-3 border-b pb-2 last:border-0">
              <dt className="text-muted-foreground">Registered on</dt>
              <dd className="font-medium text-muted-foreground">{s.createdAt.slice(0, 10)}</dd>
            </div>
          </dl>
        </Panel>

        <Panel title="Results">
          {data.results.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No assessment results yet.
            </p>
          ) : (
            <div className="-m-2 overflow-x-auto">
              <table className="w-full min-w-[32rem] text-left text-sm">
                <thead className="border-b text-xs text-muted-foreground uppercase tracking-wider">
                  <tr>
                    {["Assessment", "Score", "Status", "Submitted"].map((h) => (
                      <th key={h} className="px-2 py-3 font-medium">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.results.map((r) => (
                    <tr key={r.result.id} className="border-b last:border-0">
                      <td className="px-2 py-2.5 font-medium">{r.assessmentName}</td>
                      <td className="px-2 py-2.5 tabular-nums">{fmtPct(r.result.percentage)}</td>
                      <td className="px-2 py-2.5">
                        <PerfPill status={r.result.status} />
                      </td>
                      <td className="px-2 py-2.5 text-muted-foreground text-xs">
                        {r.result.submittedAt.slice(0, 16)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
    </>
  );

  async function toggleActive(active: boolean) {
    try {
      await setStudentActive(id, active);
      toast.success(`Account ${active ? "activated" : "deactivated"}`);
      window.location.reload();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }
}
