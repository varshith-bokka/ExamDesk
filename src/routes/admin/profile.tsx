import { createFileRoute } from "@tanstack/react-router";

import { PageHeader, Panel } from "@/components/app/common";
import { pageHead } from "@/lib/brand";
import { fmtDate, initials } from "@/lib/format";

export const Route = createFileRoute("/admin/profile")({
  head: () => pageHead("Admin profile", "Your examination cell account details."),
  component: AdminProfilePage,
});

function AdminProfilePage() {
  const { user } = Route.useRouteContext();
  return (
    <>
      <PageHeader title="Admin profile" />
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
            <div className="flex justify-between gap-3 border-b pb-2 last:border-0">
              <dt className="text-muted-foreground">Role</dt>
              <dd className="font-medium">Administrator</dd>
            </div>
            <div className="flex justify-between gap-3 border-b pb-2 last:border-0">
              <dt className="text-muted-foreground">Department</dt>
              <dd className="font-medium">{user.department}</dd>
            </div>
            <div className="flex justify-between gap-3 border-b pb-2 last:border-0">
              <dt className="text-muted-foreground">Registered on</dt>
              <dd className="font-medium text-muted-foreground">{user.createdAt.slice(0, 10)}</dd>
            </div>
          </dl>
        </Panel>
        <div className="grid content-start gap-6">
          <Panel title="Change password">
            <p className="text-sm text-muted-foreground">
              Ask the system administrator to reset your password if needed.
            </p>
          </Panel>
        </div>
      </div>
    </>
  );
}
