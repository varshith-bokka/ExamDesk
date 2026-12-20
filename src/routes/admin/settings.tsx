import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ShieldAlert, Settings as SettingsIcon, Clock, Target } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { PageHeader, Panel, StatCard } from "@/components/app/common";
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
import { errorMessage, getSettings, saveSettings } from "@/lib/api";
import { pageHead } from "@/lib/brand";
import type { Settings } from "@/lib/types";

export const Route = createFileRoute("/admin/settings")({
  head: () => pageHead("Settings", "Configure proctoring warning limits and grading rules."),
  component: SettingsPage,
});

function SettingsPage() {
  const { data } = useSuspenseQuery({ queryKey: ["admin", "settings"], queryFn: getSettings });
  const [f, setF] = useState<Settings>({ ...data });
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await saveSettings(f);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Settings"
        description="Warning limit and automatic submission behaviour for proctored assessments."
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Warning limit"
          value={f.warningLimit}
          icon={ShieldAlert}
          tone="warning"
          hint="Warnings before action"
        />
        <StatCard
          label="Limit action"
          value={f.limitAction === "auto_submit" ? "Auto-submit" : "Flag"}
          icon={SettingsIcon}
          hint="When limit is reached"
        />
        <StatCard
          label="Pass percentage"
          value={`${f.passPercentage}%`}
          icon={Target}
          tone="success"
        />
      </div>

      <Panel>
        <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2" noValidate>
          <div>
            <Label>Warning limit</Label>
            <Input
              type="number"
              value={String(f.warningLimit)}
              onChange={(e) => setF({ ...f, warningLimit: Number(e.target.value) || 1 })}
              min="1"
              max="20"
              required
            />
          </div>
          <div>
            <Label>Action at limit</Label>
            <Select
              value={f.limitAction}
              onValueChange={(v) => setF({ ...f, limitAction: v as "auto_submit" | "flag" })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Choose action" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="auto_submit">Submit assessment automatically</SelectItem>
                <SelectItem value="flag">Flag attempt for review</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="sm:col-span-2">
            <Label>Pass percentage</Label>
            <Input
              type="number"
              value={String(f.passPercentage)}
              onChange={(e) => setF({ ...f, passPercentage: Number(e.target.value) || 40 })}
              min="1"
              max="100"
              required
            />
          </div>
          <div className="sm:col-span-2 flex gap-2">
            <Button type="submit" disabled={busy}>
              {busy ? <Clock className="size-4 animate-spin" /> : null} Save settings
            </Button>
            {saved && <span className="text-xs text-success">Saved</span>}
          </div>
        </form>
      </Panel>

      <Panel title="How warnings work">
        <ul className="list-disc pl-6 space-y-1 text-sm text-muted-foreground">
          <li>
            Each fullscreen exit, tab switch or window blur during an exam records one warning with
            a timestamp.
          </li>
          <li>Warnings are shown to the student in a dialog and logged for admin review.</li>
          <li>
            When the warning limit is reached, the attempt is either submitted automatically or
            flagged, depending on this setting.
          </li>
          <li>
            Browser-based proctoring supports review but cannot prevent every form of malpractice.
          </li>
        </ul>
      </Panel>
    </>
  );
}
