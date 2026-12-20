import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ShieldAlert, Clock, User, FileText, AlertTriangle } from "lucide-react";
import { useState } from "react";

import { PageHeader, Panel, StatCard } from "@/components/app/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { errorMessage, listProctorLogs } from "@/lib/api";
import { pageHead } from "@/lib/brand";
import { fmtDateTime } from "@/lib/format";
import { yearName } from "@/lib/rules";

export const Route = createFileRoute("/admin/proctoring")({
  head: () =>
    pageHead(
      "Proctoring logs",
      "Review fullscreen exits, tab switches and window focus events recorded during assessments.",
    ),
  component: ProctoringPage,
});

function ProctoringPage() {
  const { data } = useSuspenseQuery({
    queryKey: ["admin", "proctoring"],
    queryFn: listProctorLogs,
  });
  const [query, setQuery] = useState("");
  const filtered = data.logs.filter(
    (l) =>
      l.studentName.toLowerCase().includes(query.toLowerCase()) ||
      l.assessmentName.toLowerCase().includes(query.toLowerCase()) ||
      l.log.message.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      <PageHeader
        title="Proctoring logs"
        description={`${data.logs.length} events recorded across ${data.attemptsWithViolations} attempts with violations.`}
        actions={
          <div className="flex items-center gap-2">
            <Input
              placeholder="Search student, assessment or event"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-72"
            />
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total events" value={data.logs.length} icon={FileText} />
        <StatCard
          label="Attempts with violations"
          value={data.attemptsWithViolations}
          icon={AlertTriangle}
          tone="warning"
        />
        <StatCard
          label="Auto-submitted"
          value={data.autoSubmitted}
          icon={Clock}
          tone="destructive"
        />
        <StatCard label="Flagged" value={data.flagged} icon={User} tone="warning" />
      </div>

      {filtered.length === 0 ? (
        <Panel>
          <p className="text-sm text-muted-foreground">No proctoring events match your search.</p>
        </Panel>
      ) : (
        <div className="mt-4 -m-4 overflow-x-auto sm:-m-5">
          <table className="w-full min-w-[56rem] text-left text-sm">
            <thead className="border-b text-xs text-muted-foreground uppercase tracking-wider">
              <tr>
                {["Time", "Student", "Assessment", "Event", "Detail"].map((h) => (
                  <th key={h} className="px-4 py-3 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => {
                const l = row.log;
                const icon =
                  l.type === "tab_switch" ? (
                    <AlertTriangle className="size-4 text-warning" />
                  ) : l.type === "fullscreen_exit" ? (
                    <AlertTriangle className="size-4 text-destructive" />
                  ) : (
                    <Clock className="size-4 text-muted-foreground" />
                  );
                return (
                  <tr key={l.id} className="border-b last:border-0">
                    <td className="px-4 py-3 text-muted-foreground text-xs tabular-nums">
                      {l.at.slice(0, 16)}
                    </td>
                    <td className="px-4 py-3 font-medium">{row.studentName}</td>
                    <td className="px-4 py-3 text-muted-foreground">{row.assessmentName}</td>
                    <td className="px-4 py-3">
                      {icon} {l.type.replace(/_/g, " ")}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground text-xs">{l.message}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Panel title="Warning limit" className="mt-6">
        <p className="text-sm text-muted-foreground">
          Current limit: <strong>{data.settings.warningLimit}</strong> warnings →{" "}
          {data.settings.limitAction === "auto_submit" ? "automatic submission" : "flag for review"}
          . Change this in Settings.
        </p>
      </Panel>
    </>
  );
}
