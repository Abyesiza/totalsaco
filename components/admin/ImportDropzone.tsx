"use client";

import { useState, type DragEvent } from "react";
import { Icon } from "@/components/ui/Icon";

interface ImportDropzoneProps {
  onFile: (file: File) => void;
  error?: string | null;
}

export function ImportDropzone({ onFile, error }: ImportDropzoneProps) {
  const [dragging, setDragging] = useState(false);

  const onDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) onFile(file);
  };

  return (
    <label
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      className={`flex min-h-80 flex-1 cursor-pointer flex-col items-center justify-center gap-4 rounded-lg border-2 border-dashed p-6 text-center transition-colors focus-within:ring-2 focus-within:ring-navy-700/30 ${
        dragging ? "border-gold-500 bg-gold-100/60" : "border-line bg-white hover:border-navy-700/40 hover:bg-navy-50/50"
      }`}
    >
      <span className="grid h-14 w-14 place-items-center rounded-full bg-navy-50 text-navy-800">
        <Icon name="upload" className="h-7 w-7" />
      </span>
      <span>
        <span className="block text-base font-semibold text-navy-900">Drop a bank statement PDF here</span>
        <span className="mt-1 block text-sm text-muted">
          or <span className="font-medium text-navy-700 underline">browse files</span>. Large, multi-page statements
          are read page by page in your browser.
        </span>
      </span>
      <span className="text-xs text-muted">Expected columns: Tran date · Value date · Description · Debit · Credit · Balance</span>
      {error && (
        <span role="alert" className="flex items-center gap-2 rounded-md bg-gold-100 px-3 py-2 text-sm text-navy-900">
          <Icon name="alert" className="h-4 w-4 shrink-0 text-gold-500" />
          {error}
        </span>
      )}
      <input
        type="file"
        accept="application/pdf,.pdf"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onFile(file);
          e.target.value = "";
        }}
      />
    </label>
  );
}
