import { createFileRoute, Link, useHydrated } from "@tanstack/react-router";
import {
  ArrowRight,
  BarChart3,
  ClipboardList,
  GraduationCap,
  Lock,
  ShieldCheck,
  Timer,
  Users,
} from "lucide-react";

import { Brand } from "@/components/app/brand";
import { Button } from "@/components/ui/button";
import { currentUser } from "@/lib/api";
import { APP_NAME, pageHead } from "@/lib/brand";
import { YEARS, yearName } from "@/lib/rules";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "College assessment platform",
      "Students take timed online assessments for their academic year, see results at once and track their performance. Admins manage papers, students and reports.",
    ),
  component: Index,
});

const FEATURES = [
  {
    icon: ClipboardList,
    title: "Assessments by academic year",
    text: "Each paper is assigned to a year, and optionally a department and section. Students see only what is meant for them.",
  },
  {
    icon: Timer,
    title: "A focused exam room",
    text: "Fullscreen papers with a countdown, question palette, mark for review, automatic saving and automatic submission.",
  },
  {
    icon: ShieldCheck,
    title: "Proctoring signals",
    text: "Leaving fullscreen or switching tabs raises a warning and is logged with a timestamp for staff to review.",
  },
  {
    icon: BarChart3,
    title: "Results and reports",
    text: "Instant scoring, top performers, year-wise and department-wise reports, and downloadable result sheets.",
  },
];

function Index() {
  const hydrated = useHydrated();
  const user = hydrated ? currentUser() : null;
  return (
    <div className="min-h-screen bg-background">
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-5">
        <Brand />
        <div className="flex items-center gap-2">
          {user ? (
            <Button asChild>
              <Link to={user.role === "admin" ? "/admin" : "/student"}>
                Open dashboard <ArrowRight className="size-4" />
              </Link>
            </Button>
          ) : (
            <>
              <Button asChild variant="ghost" className="hidden sm:inline-flex">
                <Link to="/admin-login">Admin</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/login">Sign in</Link>
              </Button>
            </>
          )}
        </div>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-8 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:pt-16">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
              <GraduationCap className="size-3.5 text-primary" /> Student Assessment Management
              System
            </p>
            <h1 className="mt-5 text-4xl font-semibold leading-[1.05] sm:text-6xl">
              Every test, result and rank for your college,{" "}
              <span className="rounded-md bg-highlight px-2">in one desk.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-muted-foreground">
              {APP_NAME} lets students attend the assessments assigned to their academic year and
              gives the examination cell full control over papers, students and results.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link to="/login">
                  Student sign in <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link to="/register">Register as a student</Link>
              </Button>
              <Button asChild size="lg" variant="ghost">
                <Link to="/admin-login">
                  <Users className="size-4" /> Admin sign in
                </Link>
              </Button>
            </div>
          </div>

          <div className="rounded-2xl border bg-card p-5 shadow-soft" aria-hidden>
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold">Data Structures – Mid-Term</p>
              <span className="rounded-full bg-primary px-3 py-1 font-display text-sm font-semibold tabular-nums text-primary-foreground">
                18:42
              </span>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">Question 3 of 6</p>
            <p className="mt-1 font-medium">
              Which traversal of a binary search tree visits keys in sorted order?
            </p>
            <div className="mt-4 grid gap-2">
              {["Preorder", "Inorder", "Postorder", "Level order"].map((o, i) => (
                <div
                  key={o}
                  className={
                    i === 1
                      ? "rounded-lg border-2 border-primary bg-accent px-3 py-2 text-sm font-medium text-accent-foreground"
                      : "rounded-lg border px-3 py-2 text-sm"
                  }
                >
                  {o}
                </div>
              ))}
            </div>
            <div className="mt-5 flex gap-2">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <span
                  key={n}
                  className={`grid size-8 place-items-center rounded-md text-xs font-semibold ${n < 3 ? "bg-success/15 text-success" : n === 3 ? "bg-primary text-primary-foreground" : n === 5 ? "bg-warning/20 text-warning" : "bg-muted text-muted-foreground"}`}
                >
                  {n}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section className="border-y bg-card">
          <div className="mx-auto grid max-w-6xl gap-4 px-5 py-10 sm:grid-cols-2 lg:grid-cols-4">
            {YEARS.map((y) => (
              <div key={y} className="rounded-xl border bg-background p-5">
                <p className="font-display text-4xl font-semibold text-primary">{y}</p>
                <p className="mt-2 font-semibold">{yearName(y)}</p>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Lock className="size-3.5" /> Open only to {yearName(y).toLowerCase()} students
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-5 px-5 py-16 sm:grid-cols-2">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-xl border bg-card p-6 shadow-soft">
              <span className="grid size-10 place-items-center rounded-lg bg-primary/10 text-primary">
                <f.icon className="size-5" />
              </span>
              <h2 className="mt-4 text-lg font-semibold">{f.title}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t py-6 text-center text-xs text-muted-foreground">
        {APP_NAME} · Browser-based proctoring records signals for review; it cannot prevent every
        form of malpractice.
      </footer>
    </div>
  );
}
