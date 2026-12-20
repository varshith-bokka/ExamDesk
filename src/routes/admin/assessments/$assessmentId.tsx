import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Check, Plus, Trash2, FileText, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { PageHeader, Panel, StatCard, StatusPill, PerfPill } from "@/components/app/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { deleteQuestion, errorMessage, getAssessmentDetail, saveQuestion } from "@/lib/api";
import { pageHead } from "@/lib/brand";
import { fmtDateTime, fmtPct } from "@/lib/format";
import type { Assessment, Question } from "@/lib/types";

export const Route = createFileRoute("/admin/assessments/$assessmentId")({
  head: () => pageHead("Assessment details", "Manage questions and view results for this paper."),
  component: AssessmentDetailPage,
});

function AssessmentDetailPage() {
  const { assessmentId } = Route.useParams();
  const navigate = useNavigate();
  const { data } = useSuspenseQuery({
    queryKey: ["admin", "assessment", assessmentId],
    queryFn: () => getAssessmentDetail(assessmentId),
  });
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editing, setEditing] = useState<Question | null>(null);
  const [qText, setQText] = useState("");
  const [qOptions, setQOptions] = useState(["", "", "", ""]);
  const [qCorrect, setQCorrect] = useState(0);
  const [qMarks, setQMarks] = useState("2");

  const assessment = data.assessment;
  const questions = data.questions;

  return (
    <>
      <PageHeader
        title={assessment.name}
        description={`${yearLabel(assessment.year)} · ${assessment.durationMinutes} min · ${assessment.totalMarks} marks`}
        actions={
          <div className="flex items-center gap-2">
            <Button asChild variant="outline" size="sm">
              <Link to="/admin/assessments">
                Back to assessments <ArrowLeft className="size-4" />
              </Link>
            </Button>
            <Button asChild size="sm">
              <Link to="/admin/assessments/$assessmentId/edit" params={{ assessmentId }}>
                Edit assessment
              </Link>
            </Button>
            <Button size="sm" onClick={() => setAddOpen(true)}>
              <Plus className="size-4" /> Add question
            </Button>
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
        <StatCard label="Questions" value={questions.length} icon={FileText} />
        <StatCard label="Total marks" value={data.questionMarks} icon={Check} />
        <StatCard label="Submissions" value={data.submissions} icon={FileText} />
        <StatCard
          label="Average score"
          value={data.average > 0 ? fmtPct(data.average) : "—"}
          icon={Check}
          tone="warning"
        />
      </div>

      <div className="mt-4 grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.5fr)]">
        <Panel title="Questions">
          {questions.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">
              No questions yet. Add your first question.
            </p>
          ) : (
            <div className="divide-y">
              {questions.map((q) => (
                <div key={q.id} className="p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{q.text}</p>
                      <p className="text-xs text-muted-foreground">
                        {q.marks} mark{q.marks === 1 ? "" : "s"} · Option{" "}
                        {String.fromCharCode(65 + q.correctIndex)} correct
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <Button variant="outline" size="sm" onClick={() => startEdit(q)}>
                        Edit
                      </Button>
                      <Button variant="destructive" size="sm" onClick={() => removeQuestion(q.id)}>
                        Delete
                      </Button>
                    </div>
                  </div>
                  <div className="mt-2 grid grid-cols-4 gap-1 text-xs">
                    {q.options.map((o, i) => (
                      <div
                        key={i}
                        className={`rounded-md border px-2 py-1.5 text-sm ${i === q.correctIndex ? "border-primary bg-primary/10 text-primary-foreground" : "border-border text-muted-foreground"}`}
                      >
                        {String.fromCharCode(65 + i)}. {o}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel title="Results">
          <div className="grid gap-2 text-sm">
            <div className="flex justify-between border-b pb-2">
              <span className="text-muted-foreground">Total submissions</span>
              <span className="font-medium tabular-nums">{data.submissions}</span>
            </div>
            <div className="flex justify-between border-b pb-2">
              <span className="text-muted-foreground">Average score</span>
              <span className="font-medium tabular-nums">
                {data.average > 0 ? fmtPct(data.average) : "—"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Status</span>
              <span>
                <StatusPill status={data.status} />
              </span>
            </div>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Assessment {assessment.published ? "is visible" : "is a draft"} to students.
          </p>
        </Panel>
      </div>

      <Panel className="mt-6">
        <div className="border-b px-4 py-3 sm:px-5">
          <h2 className="text-base font-semibold">Student results</h2>
        </div>
        <div className="p-4 sm:p-5 -m-4 overflow-x-auto sm:-m-5">
          <table className="w-full min-w-[48rem] text-left text-sm">
            <thead className="border-b text-xs text-muted-foreground uppercase tracking-wider">
              <tr>
                {["Student", "Roll no.", "Year", "Score", "Status", "Submitted"].map((h) => (
                  <th key={h} className="px-4 py-3 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.results.map((r) => (
                <tr key={r.result.id} className="border-b last:border-0">
                  <td className="px-4 py-3 font-medium">{r.studentName}</td>
                  <td className="px-4 py-3 text-muted-foreground tabular-nums">{r.rollNumber}</td>
                  <td className="px-4 py-3 text-muted-foreground">{yearLabel(r.year)}</td>
                  <td className="px-4 py-3 font-semibold tabular-nums">
                    {fmtPct(r.result.percentage)}
                  </td>
                  <td className="px-4 py-3">
                    <PerfPill status={r.result.status} />
                  </td>
                  <td className="px-4 py-3 text-muted-foreground text-xs">
                    {r.result.submittedAt.slice(0, 16)}
                  </td>
                </tr>
              ))}
              {data.results.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground text-sm">
                    No results yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>Add question</DialogTitle>
            <DialogDescription>
              Add a multiple-choice question to this assessment.
            </DialogDescription>
          </DialogHeader>
          <QuestionForm
            initial={{
              text: qText,
              options: qOptions,
              correctIndex: qCorrect,
              marks: Number(qMarks) || 2,
            }}
            onChangeText={setQText}
            onChangeOptions={setQOptions}
            onChangeCorrect={setQCorrect}
            onChangeMarks={setQMarks}
            onSubmit={(input) => handleSave(assessmentId, input, undefined)}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>Edit question</DialogTitle>
            <DialogDescription>
              Change the question text, options or correct answer.
            </DialogDescription>
          </DialogHeader>
          <QuestionForm
            initial={{
              text: editing?.text ?? "",
              options: editing?.options ?? ["", "", "", ""],
              correctIndex: editing?.correctIndex ?? 0,
              marks: editing?.marks ?? 2,
            }}
            onChangeText={setQText}
            onChangeOptions={setQOptions}
            onChangeCorrect={setQCorrect}
            onChangeMarks={setQMarks}
            onSubmit={(input) => handleSave(assessmentId, input, editing?.id)}
          />
        </DialogContent>
      </Dialog>
    </>
  );

  function startEdit(q: Question) {
    setEditing(q);
    setQText(q.text);
    setQOptions([...q.options]);
    setQCorrect(q.correctIndex);
    setQMarks(String(q.marks));
    setEditOpen(true);
  }

  async function handleSave(
    assessmentId: string,
    input: { text: string; options: string[]; correctIndex: number; marks: number },
    id: string | undefined,
  ) {
    try {
      await saveQuestion(assessmentId, input, id);
      toast.success(id ? "Question updated" : "Question added");
      setAddOpen(false);
      setEditOpen(false);
      setEditing(null);
      window.location.reload();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }

  async function removeQuestion(id: string) {
    if (!window.confirm("Delete this question?")) return;
    try {
      await deleteQuestion(id);
      toast.success("Question deleted");
      window.location.reload();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }
}

function QuestionForm({
  initial,
  onChangeText,
  onChangeOptions,
  onChangeCorrect,
  onChangeMarks,
  onSubmit,
}: {
  initial: { text: string; options: string[]; correctIndex: number; marks: number };
  onChangeText: (v: string) => void;
  onChangeOptions: (v: string[]) => void;
  onChangeCorrect: (v: number) => void;
  onChangeMarks: (v: string) => void;
  onSubmit: (input: {
    text: string;
    options: string[];
    correctIndex: number;
    marks: number;
  }) => void;
}) {
  const [text, setText] = useState(initial.text);
  const [options, setOptions] = useState([...initial.options]);
  const [correctIndex, setCorrectIndex] = useState(initial.correctIndex);
  const [marks, setMarks] = useState(String(initial.marks));

  function onSubmitForm(e: React.FormEvent) {
    e.preventDefault();
    onSubmit({ text, options, correctIndex, marks: Number(marks) || 0 });
  }

  return (
    <form onSubmit={onSubmitForm} className="grid gap-4">
      <div className="grid gap-2">
        <Label>Question</Label>
        <Textarea
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            onChangeText(e.target.value);
          }}
          rows={3}
          required
        />
      </div>
      <div className="grid gap-2">
        <Label>Correct answer</Label>
        <RadioGroup
          value={String(correctIndex)}
          onValueChange={(v) => {
            setCorrectIndex(Number(v));
            onChangeCorrect(Number(v));
          }}
        >
          {options.map((o, i) => (
            <RadioGroupItem key={i} value={String(i)}>
              {String.fromCharCode(65 + i)}. {o || "Option"}
            </RadioGroupItem>
          ))}
        </RadioGroup>
      </div>
      <div className="grid gap-2 md:grid-cols-4">
        {options.map((o, i) => (
          <div key={i} className="grid gap-2">
            <Label>Option {String.fromCharCode(65 + i)}</Label>
            <Input
              value={options[i]}
              onChange={(e) => {
                const next = [...options];
                next[i] = e.target.value;
                setOptions(next);
                onChangeOptions(next);
              }}
              required
            />
          </div>
        ))}
        <div className="grid gap-2">
          <Label>Marks</Label>
          <Input
            type="number"
            value={marks}
            onChange={(e) => {
              setMarks(e.target.value);
              onChangeMarks(e.target.value);
            }}
            min="0.5"
            step="0.5"
            required
          />
        </div>
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={() => onChangeText(text)}>
          Cancel
        </Button>
        <Button type="submit">Save question</Button>
      </DialogFooter>
    </form>
  );
}

function yearLabel(y: number | null) {
  return y ? ["First Year", "Second Year", "Third Year", "Fourth Year"][y - 1] : "—";
}
