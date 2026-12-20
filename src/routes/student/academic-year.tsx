import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Lock } from "lucide-react";

import { PageHeader } from "@/components/app/common";
import { pageHead } from "@/lib/brand";
import { YEARS, yearName } from "@/lib/rules";

export const Route = createFileRoute("/student/academic-year")({
  head: () => pageHead("Academic year", "Choose your academic year to see its assessments."),
  component: AcademicYearPage,
});

function AcademicYearPage() {
  const { user } = Route.useRouteContext();
  return (
    <>
      <PageHeader
        title="Academic year"
        description="Assessments are assigned by year. Only your registered year is open to you."
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {YEARS.map((y) =>
          y === user.year ? (
            <Link
              key={y}
              to="/student/assessments"
              search={{ year: y }}
              className="rounded-xl border-2 border-primary bg-card p-6 shadow-soft transition-transform hover:-translate-y-0.5"
            >
              <p className="font-display text-5xl font-semibold text-primary">{y}</p>
              <p className="mt-3 text-lg font-semibold">{yearName(y)}</p>
              <p className="mt-1 text-sm text-muted-foreground">Your registered academic year</p>
              <p className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary">
                Open assessments <ArrowRight className="size-4" />
              </p>
            </Link>
          ) : (
            <div key={y} className="rounded-xl border bg-muted/40 p-6 text-muted-foreground">
              <p className="font-display text-5xl font-semibold">{y}</p>
              <p className="mt-3 text-lg font-semibold">{yearName(y)}</p>
              <p className="mt-1 text-sm">For {yearName(y).toLowerCase()} students only</p>
              <p className="mt-4 inline-flex items-center gap-1 text-sm font-medium">
                <Lock className="size-4" /> Locked
              </p>
            </div>
          ),
        )}
      </div>
    </>
  );
}
