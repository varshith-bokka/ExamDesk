import { useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Field } from "@/components/app/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { errorMessage, login } from "@/lib/api";
import type { Role } from "@/lib/types";

export function LoginForm({
  role,
  demo,
}: {
  role: Role;
  demo: { email: string; password: string };
}) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const user = await login(email, password, role);
      toast.success(`Welcome back, ${user.name.split(" ")[0] ?? user.name}`);
      await navigate({ to: role === "admin" ? "/admin" : "/student" });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      <Field label="Email address" htmlFor="email">
        <Input
          id="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@college.edu"
        />
      </Field>
      <Field label="Password" htmlFor="password">
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </Field>
      <Button type="submit" disabled={busy} className="mt-1">
        {busy ? <Loader2 className="size-4 animate-spin" /> : null}
        Sign in
      </Button>
      <div className="rounded-lg border border-dashed bg-muted/50 p-3 text-xs text-muted-foreground">
        <p className="font-medium text-foreground">Sample {role} account</p>
        <p className="mt-1">
          {demo.email} · {demo.password}
        </p>
        <button
          type="button"
          className="mt-2 font-medium text-primary underline-offset-2 hover:underline"
          onClick={() => {
            setEmail(demo.email);
            setPassword(demo.password);
          }}
        >
          Fill in these details
        </button>
      </div>
    </form>
  );
}
