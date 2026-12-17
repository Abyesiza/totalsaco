"use client";

import { useRef, useState } from "react";
import { ImportDropzone } from "@/components/admin/ImportDropzone";
import { ImportWorkspace } from "@/components/admin/ImportWorkspace";
import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageShell } from "@/components/ui/PageShell";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { extractStatementTable } from "@/lib/statement-import/extract";
import { layoutStatement } from "@/lib/statement-import/layout";
import { readPdfText } from "@/lib/statement-import/pdf";
import type { ExtractedStatementTableResult, StatementLayoutResult } from "@/types/statement-import";

type ImportState =
  | { status: "idle"; error?: string }
  | { status: "reading"; fileName: string; page: number; pageCount: number }
  | { status: "done"; result: ExtractedStatementTableResult; layout: StatementLayoutResult; elapsedMs: number };

const MAX_FILE_BYTES = 100 * 1024 * 1024;

export function StatementImporter() {
  const [state, setState] = useState<ImportState>({ status: "idle" });
  const abortRef = useRef<AbortController | null>(null);

  const reset = () => {
    abortRef.current?.abort();
    setState({ status: "idle" });
  };

  const importFile = async (file: File) => {
    if (!/\.pdf$/i.test(file.name) && file.type !== "application/pdf") {
      setState({ status: "idle", error: `${file.name} is not a PDF file.` });
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setState({ status: "idle", error: "This PDF is larger than 100 MB. Split it and import each part." });
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const started = performance.now();
    setState({ status: "reading", fileName: file.name, page: 0, pageCount: 0 });

    try {
      const pages = await readPdfText(
        await file.arrayBuffer(),
        ({ page, pageCount }) => setState({ status: "reading", fileName: file.name, page, pageCount }),
        controller.signal,
      );
      const layout = layoutStatement(pages, file.name);
      const result = extractStatementTable(layout.document);
      if (controller.signal.aborted) return;
      setState({ status: "done", result, layout, elapsedMs: performance.now() - started });
    } catch (error) {
      if (controller.signal.aborted) return;
      const message =
        error instanceof Error && error.name === "PasswordException"
          ? "This PDF is password protected. Remove the password and try again."
          : "We could not read this PDF. Make sure it is a text-based bank statement, not a scanned image.";
      setState({ status: "idle", error: message });
    }
  };

  if (state.status === "done") {
    const { result, layout, elapsedMs } = state;
    const account = [result.accountName, result.accountNumber].filter(Boolean).join(" · ");
    return (
      <PageShell>
        <PageHeader
          eyebrow={account || result.fileName}
          title="Statement import"
          description={`${result.fileName} · ${layout.pageCount} pages · ${result.rows.length.toLocaleString()} rows · ${result.currency} · read in ${(elapsedMs / 1000).toFixed(1)}s`}
          actions={
            <Button variant="secondary" icon="upload" onClick={reset}>
              Import another
            </Button>
          }
        />
        <ImportWorkspace key={`${result.fileName}-${elapsedMs}`} result={result} />
      </PageShell>
    );
  }

  return (
    <PageShell>
      <PageHeader
        eyebrow="Extraction · owners · allocations"
        title="Statement import"
        description="Read a bank statement PDF, check every running balance, then confirm who owns each transaction."
      />
      {state.status === "reading" ? (
        <section
          aria-label="Import progress"
          aria-live="polite"
          className="flex min-h-80 flex-1 flex-col items-center justify-center gap-4 rounded-lg border border-line bg-white p-6 text-center"
        >
          <p className="font-semibold text-navy-900">Reading {state.fileName}</p>
          <div className="w-full max-w-md">
            <ProgressBar value={state.page} max={state.pageCount || 1} label="Pages read" />
          </div>
          <p className="text-sm tabular-nums text-muted">
            {state.pageCount ? `Page ${state.page} of ${state.pageCount}` : "Opening document…"}
          </p>
          <Button variant="secondary" onClick={reset}>
            Cancel
          </Button>
        </section>
      ) : (
        <ImportDropzone onFile={importFile} error={state.error} />
      )}
    </PageShell>
  );
}
