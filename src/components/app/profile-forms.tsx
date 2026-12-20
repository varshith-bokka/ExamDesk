import { useRouter } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Field, Panel } from "@/components/app/common";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { changeMyPassword, errorMessage, updateMyProfile } from "@/lib/api";
import type { PublicUser } from "@/lib/types";

export function ProfileDetailsForm({
  user,
  canEditEmail,
}: {
  user: PublicUser;
  canEditEmail: boolean;
}) {
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [busy, setBusy] = useState(false);
  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await updateMyProfile(canEditEmail ? { name, email } : { name });
      await router.invalidate();
      toast.success("Profile updated");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Panel title="Personal details">
      <form onSubmit={onSubmit} className="grid gap-4">
        <Field label="Full name" htmlFor="p-name">
          <Input id="p-name" value={name} onChange={(e) => setName(e.target.value)} required />
        </Field>
        <Field
          label="Email address"
          htmlFor="p-email"
          {...(canEditEmail ? {} : { hint: "Ask the examination cell to change your email." })}
        >
          <Input
            id="p-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={!canEditEmail}
            required
          />
        </Field>
        <Button type="submit" disabled={busy} className="w-fit">
          {busy ? <Loader2 className="size-4 animate-spin" /> : null}Save changes
        </Button>
      </form>
    </Panel>
  );
}

export function PasswordForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await changeMyPassword(current, next);
      setCurrent("");
      setNext("");
      toast.success("Password changed");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Panel title="Change password">
      <form onSubmit={onSubmit} className="grid gap-4">
        <Field label="Current password" htmlFor="pw-current">
          <Input
            id="pw-current"
            type="password"
            autoComplete="current-password"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            required
          />
        </Field>
        <Field label="New password" htmlFor="pw-new" hint="At least 6 characters.">
          <Input
            id="pw-new"
            type="password"
            autoComplete="new-password"
            value={next}
            onChange={(e) => setNext(e.target.value)}
            required
          />
        </Field>
        <Button type="submit" variant="outline" disabled={busy} className="w-fit">
          {busy ? <Loader2 className="size-4 animate-spin" /> : null}Update password
        </Button>
      </form>
    </Panel>
  );
}
