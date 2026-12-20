import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Loader2, Save } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { PageHeader, Panel } from "@/components/app/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage, getAssessmentDetail, saveAssessment } from "@/lib/api";
import { pageHead } from "@/lib/brand";
import { toLocalInput } from "@/lib/format";
import { DEPARTMENTS, SECTIONS, YEARS, yearShort } from "@/lib/rules";
import { assessmentSchema, issueMap } from "@/lib/schemas";
import type { Assessment } from "@/lib/types";

export const Route = createFileRoute("/admin/assessments/$assessmentId/edit")({
  head: () =>
    pageHead(
      "Edit assessment",
      "Change the paper details. Questions are managed on the assessment page.",
    ),
  component: EditAssessmentPage,
});

function EditAssessmentPage() {
  const { assessmentId } = Route.useParams();
  const navigate = useNavigate();
  const { data } = useSuspenseQuery({
    queryKey: ["admin", "assessment", assessmentId],
    queryFn: () => getAssessmentDetail(assessmentId),
  });
  const a: Assessment = data.assessment;
  const [f, setF] = useState({
    name: a.name,
    description: a.description,
    year: String(a.year),
    department: a.department ?? "",
    section: a.section ?? "",
    durationMinutes: String(a.durationMinutes),
    totalMarks: String(a.totalMarks),
    startAt: toLocalInput(a.startAt),
    endAt: toLocalInput(a.endAt),
    maxAttempts: String(a.maxAttempts),
    negativeMarks: String(a.negativeMarks),
    instructions: a.instructions,
    published: String(a.published),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = assessmentSchema.safeParse({
      ...f,
      year: Number(f.year),
      durationMinutes: Number(f.durationMinutes),
      totalMarks: Number(f.totalMarks),
      maxAttempts: Number(f.maxAttempts),
      negativeMarks: Number(f.negativeMarks),
      published: f.published === "true",
    });
    if (!parsed.success) {
      setErrors(issueMap(parsed.error));
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await saveAssessment(parsed.data, assessmentId);
      toast.success("Assessment updated");
      await navigate({ to: "/admin/assessments" });
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Edit assessment"
        description={a.name}
        actions={
          <Button asChild variant="outline">
            <Link to="/admin/assessments/$assessmentId" params={{ assessmentId }}>
              <ArrowLeft className="size-4" /> Back
            </Link>
          </Button>
        }
      />
      <Panel>
        <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
          <div className="sm:col-span-2">
            <Label htmlFor="a-name">Assessment name</Label>
            <Input
              id="a-name"
              value={f.name}
              onChange={(e) => set("name")(e.target.value)}
              required
            />
            {errors["name"] && <p className="text-xs text-destructive">{errors["name"]}</p>}
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="a-desc">Description</Label>
            <Textarea
              id="a-desc"
              value={f.description}
              onChange={(e) => set("description")(e.target.value)}
              rows={3}
              required
            />
            {errors["description"] && (
              <p className="text-xs text-destructive">{errors["description"]}</p>
            )}
          </div>
          <div>
            <Label htmlFor="a-year">Academic year</Label>
            <Select value={f.year} onValueChange={set("year")}>
              <SelectTrigger id="a-year">
                <SelectValue placeholder="Choose year" />
              </SelectTrigger>
              <SelectContent>
                {YEARS.map((y) => (
                  <SelectItem key={y} value={String(y)}>
                    {yearShort(y)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors["year"] && <p className="text-xs text-destructive">{errors["year"]}</p>}
          </div>
          <div>
            <Label htmlFor="a-dept">Department (optional)</Label>
            <Select value={f.department} onValueChange={set("department")}>
              <SelectTrigger id="a-dept">
                <SelectValue placeholder="Any department" />
              </SelectTrigger>
              <SelectContent>
                {DEPARTMENTS.map((d) => (
                  <SelectItem key={d} value={d}>
                    {d}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="a-section">Section (optional)</Label>
            <Select value={f.section} onValueChange={set("section")}>
              <SelectTrigger id="a-section">
                <SelectValue placeholder="Any section" />
              </SelectTrigger>
              <SelectContent>
                {SECTIONS.map((s) => (
                  <SelectItem key={s} value={s}>
                    Section {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="a-duration">Duration (minutes)</Label>
            <Input
              id="a-duration"
              type="number"
              value={f.durationMinutes}
              onChange={(e) => set("durationMinutes")(e.target.value)}
              min="1"
              required
            />
            {errors["durationMinutes"] && (
              <p className="text-xs text-destructive">{errors["durationMinutes"]}</p>
            )}
          </div>
          <div>
            <Label htmlFor="a-marks">Total marks</Label>
            <Input
              id="a-marks"
              type="number"
              value={f.totalMarks}
              onChange={(e) => set("totalMarks")(e.target.value)}
              min="1"
              required
            />
            {errors["totalMarks"] && (
              <p className="text-xs text-destructive">{errors["totalMarks"]}</p>
            )}
          </div>
          <div>
            <Label htmlFor="a-start">Start date and time</Label>
            <Input
              id="a-start"
              type="datetime-local"
              value={f.startAt}
              onChange={(e) => set("startAt")(e.target.value)}
              required
            />
            {errors["startAt"] && <p className="text-xs text-destructive">{errors["startAt"]}</p>}
          </div>
          <div>
            <Label htmlFor="a-end">End date and time</Label>
            <Input
              id="a-end"
              type="datetime-local"
              value={f.endAt}
              onChange={(e) => set("endAt")(e.target.value)}
              required
            />
            {errors["endAt"] && <p className="text-xs text-destructive">{errors["endAt"]}</p>}
          </div>
          <div>
            <Label htmlFor="a-attempts">Maximum attempts</Label>
            <Input
              id="a-attempts"
              type="number"
              value={f.maxAttempts}
              onChange={(e) => set("maxAttempts")(e.target.value)}
              min="1"
              max="10"
              required
            />
          </div>
          <div>
            <Label htmlFor="a-neg">Negative marks per wrong answer</Label>
            <Input
              id="a-neg"
              type="number"
              value={f.negativeMarks}
              onChange={(e) => set("negativeMarks")(e.target.value)}
              min="0"
              step="0.5"
              required
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="a-instr">Assessment instructions</Label>
            <Textarea
              id="a-instr"
              value={f.instructions}
              onChange={(e) => set("instructions")(e.target.value)}
              rows={4}
              required
            />
            {errors["instructions"] && (
              <p className="text-xs text-destructive">{errors["instructions"]}</p>
            )}
          </div>
          <div className="sm:col-span-2 flex items-center gap-2">
            <input
              id="a-published"
              type="checkbox"
              checked={f.published === "true"}
              onChange={(e) => set("published")(String(e.target.checked))}
            />
            <Label htmlFor="a-published" className="text-sm font-medium">
              Publish immediately (visible to students)
            </Label>
          </div>
          <div className="sm:col-span-2 flex gap-2">
            <Button type="submit" disabled={busy}>
              {busy ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
              Save changes
            </Button>
            <Button type="button" variant="outline" asChild>
              <Link to="/admin/assessments/$assessmentId" params={{ assessmentId }}>
                Cancel
              </Link>
            </Button>
          </div>
        </form>
      </Panel>
    </>
  );
}
