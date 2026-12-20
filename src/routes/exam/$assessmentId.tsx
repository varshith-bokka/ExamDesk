import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  Eraser,
  Loader2,
  Lock,
  Maximize,
  ShieldCheck,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Brand } from "@/components/app/brand";
import { EmptyState, PageLoader, StatusPill } from "@/components/app/common";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  errorMessage,
  getExam,
  logViolation,
  saveAnswers,
  startAttempt,
  submitAttempt,
  type ExamPayload,
} from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { pageHead } from "@/lib/brand";
import { fmtClock, fmtDateTime } from "@/lib/format";
import { yearName } from "@/lib/rules";
import type { Attempt, ProctorEventType, SubmitReason } from "@/lib/types";

export const Route = createFileRoute("/exam/$assessmentId")({
  ssr: false,
  beforeLoad: () => requireRole("student"),
  head: () => pageHead("Assessment", "Online examination room."),
  component: ExamPage,
});

async function enterFullscreen(): Promise<boolean> {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
    return true;
  } catch {
    return false;
  }
}
function leaveFullscreen() {
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
}

function ExamPage() {
  const { assessmentId } = Route.useParams();
  const q = useQuery({
    queryKey: ["exam", assessmentId],
    queryFn: () => getExam(assessmentId),
    retry: false,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
  const [session, setSession] = useState<{ attempt: Attempt; fullscreen: boolean } | null>(null);
  const [starting, setStarting] = useState(false);

  if (q.isPending) return <PageLoader label="Preparing your assessment…" />;
  if (q.isError) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <EmptyState
          icon={Lock}
          title="You cannot open this assessment"
          description={errorMessage(q.error)}
          action={
            <Button asChild>
              <Link to="/student/assessments">Back to my assessments</Link>
            </Button>
          }
        />
      </div>
    );
  }
  const exam = q.data;
  if (session)
    return <ExamRunner exam={exam} attempt={session.attempt} fullscreen={session.fullscreen} />;

  async function start() {
    setStarting(true);
    const fullscreen = await enterFullscreen();
    try {
      const attempt = await startAttempt(assessmentId);
      if (!fullscreen)
        toast.warning(
          "Fullscreen is not available in this window. Open the app in its own tab for the full exam mode.",
        );
      setSession({ attempt, fullscreen });
    } catch (e) {
      leaveFullscreen();
      toast.error(errorMessage(e));
    } finally {
      setStarting(false);
    }
  }

  const a = exam.assessment;
  const canStart = exam.status === "active" || exam.attempt !== null;
  return (
    <div className="min-h-screen bg-background">
      <header className="flex h-14 items-center justify-between border-b bg-card px-4 sm:px-6">
        <Brand />
        <Button asChild variant="ghost" size="sm">
          <Link to="/student/assessments">
            <ArrowLeft className="size-4" /> Back
          </Link>
        </Button>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8">
        <div className="flex flex-wrap items-center gap-2">
          <StatusPill status={exam.status} />
          <span className="text-sm text-muted-foreground">
            {yearName(a.year)}
            {a.department ? ` · ${a.department}` : ""}
          </span>
        </div>
        <h1 className="mt-2 text-3xl font-semibold">{a.name}</h1>
        <p className="mt-1 text-muted-foreground">{a.description}</p>

        <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Questions", exam.questions.length],
            ["Total marks", a.totalMarks],
            ["Duration", `${a.durationMinutes} min`],
            ["Attempts used", `${exam.attemptsUsed} of ${a.maxAttempts}`],
          ].map(([k, v]) => (
            <div key={String(k)} className="rounded-lg border bg-card p-3">
              <dt className="text-xs text-muted-foreground">{k}</dt>
              <dd className="font-display text-xl font-semibold tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>

        <section className="mt-6 rounded-xl border bg-card p-5 shadow-soft">
          <h2 className="text-lg font-semibold">Instructions</h2>
          <ul className="mt-3 grid list-disc gap-2 pl-5 text-sm">
            {a.instructions
              .split("\n")
              .filter((l) => l.trim())
              .map((l, i) => (
                <li key={i}>{l}</li>
              ))}
            {a.negativeMarks > 0 ? (
              <li>{a.negativeMarks} mark(s) are deducted for every wrong answer.</li>
            ) : (
              <li>There is no negative marking.</li>
            )}
            <li>Closes on {fmtDateTime(a.endAt)}. The timer cannot run past this time.</li>
          </ul>
          <div className="mt-4 flex items-start gap-3 rounded-lg bg-warning/12 p-3 text-sm">
            <ShieldCheck className="mt-0.5 size-5 shrink-0 text-warning" />
            <p>
              This assessment is monitored. Leaving fullscreen, switching tabs or moving to another
              window is recorded with the time. After{" "}
              <strong>{exam.proctoring.warningLimit}</strong> warnings your attempt is{" "}
              {exam.proctoring.limitAction === "auto_submit"
                ? "submitted automatically"
                : "flagged for review"}
              .
            </p>
          </div>
        </section>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button size="lg" disabled={!canStart || starting} onClick={start}>
            {starting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Maximize className="size-4" />
            )}
            {exam.attempt ? "Resume in fullscreen" : "Start in fullscreen"}
          </Button>
          {!canStart ? (
            <p className="text-sm text-muted-foreground">
              {exam.status === "upcoming"
                ? `Opens ${fmtDateTime(a.startAt)}.`
                : exam.status === "completed"
                  ? "You have already completed this assessment."
                  : "This assessment is closed."}
            </p>
          ) : null}
        </div>
      </main>
    </div>
  );
}

interface Warning {
  count: number;
  limit: number;
  flagged: boolean;
  message: string;
}

function ExamRunner({
  exam,
  attempt,
  fullscreen,
}: {
  exam: ExamPayload;
  attempt: Attempt;
  fullscreen: boolean;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const questions = exam.questions;
  const [answers, setAnswers] = useState<Record<string, number>>(attempt.answers);
  const [marked, setMarked] = useState<string[]>(attempt.marked);
  const [index, setIndex] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [saved, setSaved] = useState<"idle" | "saving" | "saved">("idle");
  const [confirm, setConfirm] = useState(false);
  const [warning, setWarning] = useState<Warning | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [violations, setViolations] = useState(attempt.violations);

  const done = useRef(false);
  const lastViolation = useRef(0);
  const latest = useRef({ answers, marked });
  latest.current = { answers, marked };

  const finish = useCallback(
    async (resultId: string) => {
      leaveFullscreen();
      await queryClient.invalidateQueries();
      await navigate({ to: "/student/results/$resultId", params: { resultId } });
    },
    [navigate, queryClient],
  );

  const submit = useCallback(
    async (reason: SubmitReason) => {
      if (done.current) return;
      done.current = true;
      setSubmitting(true);
      try {
        await saveAnswers(attempt.id, latest.current.answers, latest.current.marked);
        const result = await submitAttempt(attempt.id, reason);
        if (reason === "timeout")
          toast.info("Time is up. Your assessment was submitted automatically.");
        else toast.success("Assessment submitted");
        await finish(result.id);
      } catch (e) {
        done.current = false;
        setSubmitting(false);
        toast.error(errorMessage(e));
      }
    },
    [attempt.id, finish],
  );

  // Countdown, and automatic submission when it reaches zero.
  const remaining = (new Date(attempt.deadline).getTime() - now) / 1000;
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (remaining <= 0) void submit("timeout");
  }, [remaining, submit]);

  // Automatic saving shortly after every change.
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    setSaved("saving");
    const t = setTimeout(() => {
      saveAnswers(attempt.id, answers, marked).then(
        () => setSaved("saved"),
        () => setSaved("idle"),
      );
    }, 300);
    return () => clearTimeout(t);
  }, [answers, marked, attempt.id]);

  // Proctoring signals: fullscreen exit, tab switch, window focus loss.
  useEffect(() => {
    async function report(type: ProctorEventType, message: string) {
      if (done.current) return;
      const t = Date.now();
      if (t - lastViolation.current < 1200) return; // one action often fires two browser events
      lastViolation.current = t;
      try {
        await saveAnswers(attempt.id, latest.current.answers, latest.current.marked);
        const res = await logViolation(attempt.id, type, message);
        setViolations(res.count);
        if (res.outcome === "auto_submit" && res.resultId) {
          done.current = true;
          toast.error("Warning limit reached. Your assessment was submitted automatically.");
          await finish(res.resultId);
        } else {
          setWarning({
            count: res.count,
            limit: res.limit,
            flagged: res.outcome === "flag",
            message,
          });
        }
      } catch (e) {
        toast.error(errorMessage(e));
      }
    }
    const onFs = () => {
      if (fullscreen && !document.fullscreenElement)
        void report("fullscreen_exit", "Left fullscreen mode");
    };
    const onVis = () => {
      if (document.hidden) void report("tab_switch", "Switched to another tab or window");
    };
    const onBlur = () => void report("window_blur", "Exam window lost focus");
    document.addEventListener("fullscreenchange", onFs);
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("blur", onBlur);
    return () => {
      document.removeEventListener("fullscreenchange", onFs);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("blur", onBlur);
    };
  }, [attempt.id, finish, fullscreen]);

  const q = questions[index];
  if (!q) return <PageLoader />;
  const answeredCount = questions.filter((x) => answers[x.id] !== undefined).length;
  const isMarked = marked.includes(q.id);
  const chosen = answers[q.id];
  const low = remaining <= 60;

  const toggleMark = () =>
    setMarked((m) => (m.includes(q.id) ? m.filter((x) => x !== q.id) : [...m, q.id]));
  const clear = () =>
    setAnswers((a) => {
      const { [q.id]: _removed, ...rest } = a;
      return rest;
    });

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-20 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b bg-card px-4 py-2.5 sm:px-6">
        <div className="min-w-0">
          <p className="truncate font-display text-base font-semibold sm:text-lg">
            {exam.assessment.name}
          </p>
          <p className="text-xs text-muted-foreground">
            {answeredCount} of {questions.length} answered
            <span className="ml-2" aria-live="polite">
              {saved === "saving" ? "· Saving…" : saved === "saved" ? "· All answers saved" : ""}
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <div
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 font-display text-base font-semibold tabular-nums ${low ? "bg-destructive text-destructive-foreground" : "bg-primary text-primary-foreground"}`}
            role="timer"
            aria-label="Time remaining"
          >
            <Clock className="size-4" />
            {fmtClock(remaining)}
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={submitting}
            onClick={() => setConfirm(true)}
          >
            Submit
          </Button>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-6xl flex-1 gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <section className="flex flex-col rounded-xl border bg-card p-5 shadow-soft sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
            <span>
              Question {index + 1} of {questions.length}
            </span>
            <span>
              {q.marks} mark{q.marks === 1 ? "" : "s"}
              {exam.assessment.negativeMarks > 0
                ? ` · −${exam.assessment.negativeMarks} if wrong`
                : ""}
            </span>
          </div>
          <h2 className="mt-3 text-xl font-semibold leading-snug">{q.text}</h2>

          <RadioGroup
            className="mt-6 grid gap-3"
            value={chosen === undefined ? "" : String(chosen)}
            onValueChange={(v) => setAnswers((a) => ({ ...a, [q.id]: Number(v) }))}
            aria-label="Answer options"
          >
            {q.options.map((o, i) => (
              <Label
                key={i}
                htmlFor={`${q.id}-${i}`}
                className={`flex cursor-pointer items-center gap-3 rounded-lg border-2 px-4 py-3 text-sm font-normal transition-colors ${chosen === i ? "border-primary bg-accent text-accent-foreground" : "border-border hover:bg-muted/60"}`}
              >
                <RadioGroupItem id={`${q.id}-${i}`} value={String(i)} />
                <span className="font-semibold">{String.fromCharCode(65 + i)}.</span>
                <span className="min-w-0">{o}</span>
              </Label>
            ))}
          </RadioGroup>

          <div className="mt-8 flex flex-wrap items-center gap-2 border-t pt-5">
            <Button variant="outline" disabled={index === 0} onClick={() => setIndex((i) => i - 1)}>
              <ArrowLeft className="size-4" /> Previous
            </Button>
            <Button variant={isMarked ? "secondary" : "outline"} onClick={toggleMark}>
              <Bookmark className="size-4" /> {isMarked ? "Unmark Review" : "Mark for Review"}
            </Button>
            <Button variant="ghost" disabled={chosen === undefined} onClick={clear}>
              <Eraser className="size-4" /> Clear Response
            </Button>
            <Button
              className="ml-auto"
              disabled={index === questions.length - 1}
              onClick={() => setIndex((i) => i + 1)}
            >
              Next <ArrowRight className="size-4" />
            </Button>
          </div>
        </section>

        <aside className="grid content-start gap-4">
          <div className="rounded-xl border bg-card p-4 shadow-soft">
            <h3 className="text-sm font-semibold">Question navigation</h3>
            <div className="mt-3 grid grid-cols-6 gap-2 lg:grid-cols-5">
              {questions.map((x, i) => {
                const ans = answers[x.id] !== undefined;
                const mk = marked.includes(x.id);
                const state = mk ? "marked for review" : ans ? "answered" : "unanswered";
                return (
                  <button
                    key={x.id}
                    onClick={() => setIndex(i)}
                    aria-label={`Question ${i + 1}, ${state}`}
                    aria-current={i === index}
                    className={`grid h-9 place-items-center rounded-md text-sm font-semibold transition-colors ${mk ? "bg-warning/20 text-warning" : ans ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"} ${i === index ? "ring-2 ring-primary ring-offset-2 ring-offset-card" : ""}`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
            <ul className="mt-4 grid gap-1.5 text-xs text-muted-foreground">
              <li className="flex items-center gap-2">
                <span className="size-3 rounded-sm bg-success/40" /> Answered ({answeredCount})
              </li>
              <li className="flex items-center gap-2">
                <span className="size-3 rounded-sm bg-muted ring-1 ring-border" /> Unanswered (
                {questions.length - answeredCount})
              </li>
              <li className="flex items-center gap-2">
                <span className="size-3 rounded-sm bg-warning/40" /> Marked for review (
                {marked.length})
              </li>
            </ul>
          </div>
          <div className="rounded-xl border bg-card p-4 text-sm shadow-soft">
            <h3 className="flex items-center gap-2 font-semibold">
              <ShieldCheck className="size-4 text-primary" /> Proctoring
            </h3>
            <p className="mt-2 text-muted-foreground">
              Warnings:{" "}
              <strong className={violations > 0 ? "text-destructive" : "text-foreground"}>
                {violations}
              </strong>{" "}
              of {exam.proctoring.warningLimit}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {fullscreen
                ? "Stay in fullscreen and on this tab."
                : "Fullscreen is unavailable here; tab switches are still recorded."}
            </p>
          </div>
        </aside>
      </div>

      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Submit your assessment?</AlertDialogTitle>
            <AlertDialogDescription>
              You have answered {answeredCount} of {questions.length} questions
              {questions.length - answeredCount > 0
                ? `, and ${questions.length - answeredCount} are unanswered`
                : ""}
              {marked.length > 0 ? `. ${marked.length} marked for review` : ""}. You cannot change
              your answers after submitting.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep working</AlertDialogCancel>
            <AlertDialogAction onClick={() => void submit("manual")}>
              <CheckCircle2 className="size-4" /> Submit now
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={warning !== null}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="size-5" /> Warning {warning?.count} of {warning?.limit}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {warning?.message}. This has been recorded with the time.{" "}
              {warning?.flagged
                ? "You have reached the warning limit and this attempt is flagged for review by the examination cell."
                : exam.proctoring.limitAction === "auto_submit"
                  ? `At ${warning?.limit} warnings your assessment is submitted automatically.`
                  : `At ${warning?.limit} warnings your attempt is flagged for review.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction
              onClick={() => {
                lastViolation.current = Date.now();
                setWarning(null);
                if (fullscreen) void enterFullscreen();
              }}
            >
              Return to the assessment
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
