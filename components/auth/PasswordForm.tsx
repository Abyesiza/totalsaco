"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { setPassword, verifyPassword } from "@/lib/members/store";

interface PasswordFormProps {
  memberId: string;
  /** Members changing their own password must enter the current one; admins resetting do not. */
  requireCurrent?: boolean;
  onDone?: () => void;
  onCancel?: () => void;
}

export const MIN_PASSWORD = 8;

export function PasswordForm({ memberId, requireCurrent = false, onDone, onCancel }: PasswordFormProps) {
  const [message, setMessage] = useState<{ tone: "error" | "ok"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const current = String(data.get("current") ?? "");
    const next = String(data.get("password") ?? "");
    const confirm = String(data.get("confirm") ?? "");

    if (next.length < MIN_PASSWORD) return setMessage({ tone: "error", text: `Use at least ${MIN_PASSWORD} characters.` });
    if (next !== confirm) return setMessage({ tone: "error", text: "The two new passwords do not match." });

    setSaving(true);
    if (requireCurrent && !(await verifyPassword(memberId, current))) {
      setSaving(false);
      return setMessage({ tone: "error", text: "Your current password is incorrect." });
    }
    await setPassword(memberId, next);
    setSaving(false);
    form.reset();
    setMessage({ tone: "ok", text: "Password updated." });
    onDone?.();
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      {requireCurrent && (
        <TextField label="Current password" name="current" type="password" autoComplete="current-password" required />
      )}
      <TextField
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        hint={`At least ${MIN_PASSWORD} characters.`}
        required
      />
      <TextField label="Confirm new password" name="confirm" type="password" autoComplete="new-password" required />
      {message && (
        <p
          role={message.tone === "error" ? "alert" : "status"}
          className={`rounded-md px-3 py-2 text-sm ${message.tone === "error" ? "bg-gold-100 text-navy-900" : "bg-navy-50 text-navy-800"}`}
        >
          {message.text}
        </p>
      )}
      <div className="flex gap-3">
        <Button type="submit" icon="check" disabled={saving}>
          {saving ? "Saving…" : "Update password"}
        </Button>
        {onCancel && (
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
