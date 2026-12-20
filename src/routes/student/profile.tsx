import { createFileRoute } from "@tanstack/react-router";

import { PageHeader, Panel } from "@/components/app/common";
import { PasswordForm, ProfileDetailsForm } from "@/components/app/profile-forms";
import { pageHead } from "@/lib/brand";
import { fmtDate, initials } from "@/lib/format";
import { yearShort } from "@/lib/rules";

export const Route = createFileRoute("/student/profile")({
  head: () => pageHead("My profile", "Your student details and password."),
  component: ProfilePage,
});

function ProfilePage() {
  const { user } = Route.useRouteContext();
  const facts: [string, string][] = [
    ["Roll number", user.rollNumber],
    ["Academic year", yearShort(user.year)],
    ["Department", user.department],
    ["Section", user.section],
    ["Registered on", fmtDate(user.createdAt)],
  ];
  return (
    <>
      <PageHeader title="My profile" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Panel>
          <div className="flex items-center gap-4">
            <span className="grid size-16 shrink-0 place-items-center rounded-full bg-primary font-display text-xl font-semibold text-primary-foreground">
              {initials(user.name)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold">{user.name}</p>
              <p className="truncate text-sm text-muted-foreground">{user.email}</p>
            </div>
          </div>
          <dl className="mt-5 grid gap-2 text-sm">
            {facts.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 border-b pb-2 last:border-0">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="font-medium">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-muted-foreground">
            Your academic year, department, section and roll number can be changed only by the
            examination cell.
          </p>
        </Panel>
        <div className="grid content-start gap-6">
          <ProfileDetailsForm user={user} canEditEmail={false} />
          <PasswordForm />
        </div>
      </div>
    </>
  );
}
