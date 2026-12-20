import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Loader2, PlayCircle } from "lucide-react";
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
import { errorMessage, saveAssessment } from "@/lib/api";
import { pageHead } from "@/lib/brand";
import { toLocalInput } from "@/lib/format";
import { DEPARTMENTS, SECTIONS, YEARS, yearShort } from "@/lib/rules";
import { assessmentSchema, issueMap } from "@/lib/schemas";

export const Route = createFileRoute("/admin/assessments/new")({
  head: () =>
    pageHead("Create assessment", "Set up a new paper and assign it to an academic year."),
  component: CreateAssessmentPage,
});

function CreateAssessmentPage() {
  const navigate = useNavigate();
  const [f, setF] = useState({
    name: "",
    description: "",
    year: "",
    department: "",
    section: "",
    durationMinutes: "",
    totalMarks: "",
    startAt: "",
    endAt: "",
    maxAttempts: "1",
    negativeMarks: "0",
    instructions: "",
    published: "false",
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
      await saveAssessment(parsed.data);
      toast.success("Assessment created");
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
        title="Create assessment"
        description="Fill in the paper details, then add questions on the next screen."
        actions={
          <Button asChild variant="outline">
            <Link to="/admin/assessments">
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
              value={f.startAt ? toLocalInput(f.startAt) : ""}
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
              value={f.endAt ? toLocalInput(f.endAt) : ""}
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
              {busy ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <PlayCircle className="size-4" />
              )}
              Create assessment
            </Button>
            <Button type="button" variant="outline" asChild>
              <Link to="/admin/assessments">Cancel</Link>
            </Button>
          </div>
        </form>
      </Panel>
    </>
  );
}
