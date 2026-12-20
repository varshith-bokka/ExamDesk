import { CheckCircle2, Download, FileSpreadsheet, Loader2, Upload, XCircle } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { Pill } from "@/components/app/common";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { errorMessage } from "@/lib/api";
import { downloadCsv, readSheetFile } from "@/lib/files";

export interface ParsedRow<T> {
  cells: string[];
  value: T | null;
  errors: string[];
}

interface Props<T> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  headings: string[];
  sampleRows: string[][];
  templateName: string;
  /** Checks every row of the uploaded sheet and says which ones can be imported. */
  parse: (records: Record<string, string>[]) => Promise<ParsedRow<T>[]> | ParsedRow<T>[];
  onImport: (values: T[]) => Promise<string>;
}

export function BulkImportDialog<T>({
  open,
  onOpenChange,
  title,
  description,
  headings,
  sampleRows,
  templateName,
  parse,
  onImport,
}: Props<T>) {
  const [rows, setRows] = useState<ParsedRow<T>[] | null>(null);
  const [fileName, setFileName] = useState("");
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const valid = rows?.filter((r) => r.value !== null) ?? [];
  const invalid = (rows?.length ?? 0) - valid.length;

  function close(next: boolean) {
    if (!next) {
      setRows(null);
      setFileName("");
    }
    onOpenChange(next);
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try {
      const records = await readSheetFile(file);
      if (records.length === 0) throw new Error("The file has no rows below the heading row.");
      setRows(await parse(records));
      setFileName(file.name);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  async function doImport() {
    setBusy(true);
    try {
      const message = await onImport(valid.map((r) => r.value as T));
      toast.success(message);
      close(false);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border p-4">
            <p className="text-sm font-medium">1. Get the sample template</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Opens in Excel or Google Sheets. Keep the heading row as it is.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={() => downloadCsv(templateName, [headings, ...sampleRows])}
            >
              <Download className="size-4" />
              Download template
            </Button>
          </div>
          <div className="rounded-lg border p-4">
            <p className="text-sm font-medium">2. Upload your file</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Excel (.xlsx) or CSV. Nothing is saved until you confirm below.
            </p>
            <input
              ref={input}
              type="file"
              accept=".csv,.xlsx"
              className="sr-only"
              aria-label="Upload file"
              onChange={(e) => onFile(e.target.files?.[0])}
            />
            <Button
              size="sm"
              className="mt-3"
              disabled={busy}
              onClick={() => input.current?.click()}
            >
              {busy && !rows ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Upload className="size-4" />
              )}
              {rows ? "Choose another file" : "Choose file"}
            </Button>
          </div>
        </div>

        {rows ? (
          <div className="grid gap-3">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <FileSpreadsheet className="size-4 text-muted-foreground" />
              <span className="min-w-0 truncate font-medium">{fileName}</span>
              <Pill tone="active">{valid.length} ready to import</Pill>
              <Pill tone={invalid ? "danger" : "neutral"}>{invalid} with problems</Pill>
            </div>
            <div className="max-h-72 overflow-auto rounded-lg border">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-muted">
                  <tr>
                    <th className="px-2 py-2 font-medium">Row</th>
                    {headings.map((h) => (
                      <th key={h} className="px-2 py-2 font-medium">
                        {h}
                      </th>
                    ))}
                    <th className="px-2 py-2 font-medium">Check</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr
                      key={i}
                      className={r.value === null ? "border-t bg-destructive/5" : "border-t"}
                    >
                      <td className="px-2 py-1.5 tabular-nums text-muted-foreground">{i + 2}</td>
                      {headings.map((h, c) => (
                        <td key={h} className="max-w-40 truncate px-2 py-1.5">
                          {r.cells[c] ?? ""}
                        </td>
                      ))}
                      <td className="px-2 py-1.5">
                        {r.value === null ? (
                          <span className="flex items-start gap-1 text-destructive">
                            <XCircle className="mt-0.5 size-3.5 shrink-0" />
                            {r.errors.join("; ")}
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-success">
                            <CheckCircle2 className="size-3.5" />
                            OK
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}

        <DialogFooter>
          <Button variant="outline" onClick={() => close(false)}>
            Cancel
          </Button>
          <Button disabled={busy || valid.length === 0} onClick={doImport}>
            {busy && rows ? <Loader2 className="size-4 animate-spin" /> : null}
            Import {valid.length} valid {valid.length === 1 ? "row" : "rows"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
