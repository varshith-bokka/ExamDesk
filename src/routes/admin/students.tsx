import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Search, User, Clock, RefreshCw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { PageHeader, Panel, StatCard, StatusPill } from "@/components/app/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  errorMessage,
  importStudents,
  listStudents,
  listTakenIdentifiers,
  setStudentActive,
  type StudentRow,
} from "@/lib/api";
import { pageHead } from "@/lib/brand";
import { fmtPct } from "@/lib/format";
import { DEPARTMENTS, SECTIONS, YEARS, yearShort } from "@/lib/rules";
import { BulkImportDialog } from "@/components/app/bulk-import";

export const Route = createFileRoute("/admin/students")({
  head: () =>
    pageHead("Manage students", "View, search and manage all registered student accounts."),
  component: StudentsPage,
});

function StudentsPage() {
  const { data } = useSuspenseQuery({ queryKey: ["admin", "students"], queryFn: listStudents });
  const [query, setQuery] = useState("");
  const [yearFilter, setYearFilter] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [sectionFilter, setSectionFilter] = useState("");
  const [importOpen, setImportOpen] = useState(false);

  const filtered = data.filter((r) => {
    const s = r.student;
    const matchQuery =
      s.name.toLowerCase().includes(query.toLowerCase()) ||
      s.email.toLowerCase().includes(query.toLowerCase()) ||
      s.rollNumber.toLowerCase().includes(query.toLowerCase());
    const matchYear = yearFilter ? String(s.year) === yearFilter : true;
    const matchDept = deptFilter ? s.department === deptFilter : true;
    const matchSection = sectionFilter ? s.section === sectionFilter : true;
    return matchQuery && matchYear && matchDept && matchSection;
  });

  return (
    <>
      <PageHeader
        title="Manage students"
        description={`${data.length} registered students across all academic years.`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Input
              placeholder="Search name, email or roll number"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-72"
            />
            <Select value={yearFilter} onValueChange={setYearFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Year" />
              </SelectTrigger>
              <SelectContent>
                {YEARS.map((y) => (
                  <SelectItem key={y} value={String(y)}>
                    {yearShort(y)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={deptFilter} onValueChange={setDeptFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Department" />
              </SelectTrigger>
              <SelectContent>
                {DEPARTMENTS.map((d) => (
                  <SelectItem key={d} value={d}>
                    {d}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={sectionFilter} onValueChange={setSectionFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Section" />
              </SelectTrigger>
              <SelectContent>
                {SECTIONS.map((s) => (
                  <SelectItem key={s} value={s}>
                    Section {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button size="sm" onClick={() => setImportOpen(true)}>
              <User className="size-4" /> Import
            </Button>
            <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
              <RefreshCw className="size-4" />
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Registered students" value={data.length} icon={User} />
        <StatCard
          label="Active"
          value={data.filter((r) => r.student.active).length}
          icon={Clock}
          tone="success"
        />
        <StatCard
          label="Deactivated"
          value={data.filter((r) => !r.student.active).length}
          icon={User}
          tone="destructive"
        />
        <StatCard
          label="With results"
          value={data.filter((r) => r.tests > 0).length}
          icon={Clock}
        />
      </div>

      {filtered.length === 0 ? (
        <Panel>
          <p className="text-sm text-muted-foreground">No students match your filters.</p>
        </Panel>
      ) : (
        <div className="mt-4 -m-4 overflow-x-auto sm:-m-5">
          <table className="w-full min-w-[56rem] text-left text-sm">
            <thead className="border-b text-xs text-muted-foreground uppercase tracking-wider">
              <tr>
                {[
                  "Student",
                  "Roll no.",
                  "Year",
                  "Dept",
                  "Section",
                  "Tests",
                  "Avg",
                  "Status",
                  "Actions",
                ].map((h) => (
                  <th key={h} className="px-4 py-3 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => {
                const s = r.student;
                return (
                  <tr key={s.id} className="border-b last:border-0">
                    <td className="px-4 py-3 font-medium">{s.name}</td>
                    <td className="px-4 py-3 text-muted-foreground tabular-nums">{s.rollNumber}</td>
                    <td className="px-4 py-3 text-muted-foreground">{yearShort(s.year)}</td>
                    <td className="px-4 py-3 text-muted-foreground">{s.department}</td>
                    <td className="px-4 py-3 text-muted-foreground">Section {s.section}</td>
                    <td className="px-4 py-3 tabular-nums">{r.tests}</td>
                    <td className="px-4 py-3 font-semibold tabular-nums">
                      {r.average > 0 ? fmtPct(r.average) : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <Button
                        size="sm"
                        variant={s.active ? "outline" : "secondary"}
                        onClick={() => toggleActive(s.id, !s.active)}
                      >
                        {s.active ? "Active" : "Inactive"}
                      </Button>
                    </td>
                    <td className="px-4 py-3">
                      <Button asChild size="sm" variant="outline">
                        <Link to="/admin/students/$id" params={{ id: s.id }}>
                          View
                        </Link>
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <BulkImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        title="Import students"
        description="Upload a CSV or Excel file with student details. Duplicates are skipped."
        headings={[
          "Full name",
          "Email address",
          "Password",
          "Roll number",
          "Academic year",
          "Department",
          "Section",
        ]}
        sampleRows={[
          ["Ananya Iyer", "ananya@college.edu", "welcome123", "1CSE101", "1", "CSE", "A"],
          ["Rohan Verma", "rohan@college.edu", "welcome123", "1CSE102", "1", "CSE", "B"],
        ]}
        templateName="students-template.csv"
        parse={async (records) => {
          const taken = await listTakenIdentifiers();
          const takenEmails = new Set(taken.emails.map((e) => e.toLowerCase()));
          const takenRolls = new Set(taken.rolls.map((r) => r.toLowerCase()));
          return records.map((rec) => {
            const errors: string[] = [];
            const name = rec["full name"] || rec["name"] || "";
            const email = (rec["email address"] || rec["email"] || "").toLowerCase();
            const password = rec["password"] || "";
            const rollNumber = rec["roll number"] || rec["rollnumber"] || "";
            const year = Number(rec["academic year"] || rec["academicyear"] || "");
            const department = rec["department"] || "";
            const section = rec["section"] || "";
            if (!name) errors.push("Full name is required");
            if (!email) errors.push("Email is required");
            else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push("Invalid email");
            else if (takenEmails.has(email)) errors.push("Email already registered");
            if (!password) errors.push("Password is required");
            else if (password.length < 6) errors.push("Password must be at least 6 characters");
            if (!rollNumber) errors.push("Roll number is required");
            else if (takenRolls.has(rollNumber.toLowerCase()))
              errors.push("Roll number already registered");
            if (![1, 2, 3, 4].includes(year)) errors.push("Academic year must be 1-4");
            if (!department) errors.push("Department is required");
            if (!section) errors.push("Section is required");
            return {
              cells: [name, email, password, rollNumber, String(year), department, section],
              value:
                errors.length === 0
                  ? {
                      name,
                      email,
                      password,
                      rollNumber,
                      year: year as 1 | 2 | 3 | 4,
                      department,
                      section,
                    }
                  : null,
              errors,
            };
          });
        }}
        onImport={async (rows) => {
          const { imported, skipped } = await importStudents(rows);
          return `Imported ${imported} student${imported === 1 ? "" : "s"}${skipped > 0 ? `, skipped ${skipped} duplicate` : ""}`;
        }}
      />
    </>
  );

  async function toggleActive(id: string, active: boolean) {
    try {
      await setStudentActive(id, active);
      toast.success(`Account ${active ? "activated" : "deactivated"}`);
      window.location.reload();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }
}
