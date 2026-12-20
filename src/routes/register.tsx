import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AuthLayout } from "@/components/app/auth-layout";
import { Field } from "@/components/app/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { errorMessage, register } from "@/lib/api";
import { redirectIfSignedIn } from "@/lib/auth";
import { pageHead } from "@/lib/brand";
import { DEPARTMENTS, SECTIONS, YEARS, toYear, yearShort } from "@/lib/rules";
import { issueMap, registerSchema } from "@/lib/schemas";

export const Route = createFileRoute("/register")({
  beforeLoad: () => redirectIfSignedIn(),
  head: () =>
    pageHead(
      "Student registration",
      "Create your student account to attend assessments for your academic year.",
    ),
  component: RegisterPage,
});

function RegisterPage() {
  const navigate = useNavigate();
  const [f, setF] = useState({
    name: "",
    email: "",
    password: "",
    rollNumber: "",
    year: "",
    department: "",
    section: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = registerSchema.safeParse({ ...f, year: toYear(f.year) });
    if (!parsed.success) {
      setErrors(issueMap(parsed.error));
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      await register(parsed.data);
      toast.success("Your account is ready");
      await navigate({ to: "/student" });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Create your student account"
      subtitle="Your academic year decides which assessments you can attend."
      footer={
        <p>
          Already registered?{" "}
          <Link to="/login" className="font-medium text-primary hover:underline">
            Sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
        <Field label="Full name" htmlFor="name" error={errors["name"]} className="sm:col-span-2">
          <Input
            id="name"
            autoComplete="name"
            value={f.name}
            onChange={(e) => set("name")(e.target.value)}
          />
        </Field>
        <Field label="Email address" htmlFor="email" error={errors["email"]}>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={f.email}
            onChange={(e) => set("email")(e.target.value)}
          />
        </Field>
        <Field label="Password" htmlFor="password" error={errors["password"]}>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            value={f.password}
            onChange={(e) => set("password")(e.target.value)}
          />
        </Field>
        <Field label="Roll number" htmlFor="roll" error={errors["rollNumber"]}>
          <Input
            id="roll"
            value={f.rollNumber}
            onChange={(e) => set("rollNumber")(e.target.value)}
          />
        </Field>
        <Field label="Academic year" htmlFor="year" error={errors["year"]}>
          <Select value={f.year} onValueChange={set("year")}>
            <SelectTrigger id="year">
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
        </Field>
        <Field label="Department" htmlFor="dept" error={errors["department"]}>
          <Select value={f.department} onValueChange={set("department")}>
            <SelectTrigger id="dept">
              <SelectValue placeholder="Choose department" />
            </SelectTrigger>
            <SelectContent>
              {DEPARTMENTS.map((d) => (
                <SelectItem key={d} value={d}>
                  {d}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field label="Section" htmlFor="section" error={errors["section"]}>
          <Select value={f.section} onValueChange={set("section")}>
            <SelectTrigger id="section">
              <SelectValue placeholder="Choose section" />
            </SelectTrigger>
            <SelectContent>
              {SECTIONS.map((s) => (
                <SelectItem key={s} value={s}>
                  Section {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Button type="submit" disabled={busy} className="mt-1 sm:col-span-2">
          {busy ? <Loader2 className="size-4 animate-spin" /> : null}
          Create account
        </Button>
      </form>
    </AuthLayout>
  );
}
