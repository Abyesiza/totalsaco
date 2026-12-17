"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { addMembers, parseMembersCsv, useMembers } from "@/lib/members/store";

export function MemberBulkImport() {
  const members = useMembers();
  const [text, setText] = useState("");
  const [message, setMessage] = useState<string | null>(null);

  const onImport = () => {
    const existing = new Set(members.map((m) => m.email).filter(Boolean));
    const parsed = parseMembersCsv(text);
    const fresh = parsed.filter((m) => !m.email || !existing.has(m.email));
    if (fresh.length === 0) {
      setMessage(parsed.length ? "All of these emails are already members." : "No rows found. Use: name, email, phones.");
      return;
    }
    addMembers(fresh);
    setText("");
    const skipped = parsed.length - fresh.length;
    setMessage(
      `${fresh.length} member(s) added${skipped ? `, ${skipped} skipped as duplicates` : ""}. Set a password for each before they can sign in.`,
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <label className="text-sm">
        <span className="block font-medium text-ink">Paste rows</span>
        <span className="block text-xs text-muted">name, email, phones — use | between several phones.</span>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={5}
          placeholder={"Mugisha Ivan, ivan@example.com, 0772000111|0701000222\nNamubiru Joy, joy@example.com, 0752333444"}
          className="mt-1.5 w-full rounded-md border border-line bg-white px-3 py-2 font-mono text-xs text-ink focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20"
        />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" icon="upload" onClick={onImport} disabled={!text.trim()}>
          Import rows
        </Button>
        {message && (
          <span role="status" className="text-sm text-muted">
            {message}
          </span>
        )}
      </div>
    </div>
  );
}
