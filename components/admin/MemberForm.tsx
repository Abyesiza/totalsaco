"use client";

import { useState, type FormEvent } from "react";
import { MIN_PASSWORD } from "@/components/auth/PasswordForm";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { canonicalPhone } from "@/lib/members/match";
import { newMemberId, nextMemberNo, normalizeEmail, passwordFields, saveMember, splitList } from "@/lib/members/store";
import type { CircleMember, UserRole } from "@/types/members";

interface MemberFormProps {
  member: CircleMember | null;
  members: CircleMember[];
  currentUserId: string | null;
  onDone: () => void;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function MemberForm({ member, members, currentUserId, onDone }: MemberFormProps) {
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const isSelf = member?.id === currentUserId;

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") ?? "").trim();
    const email = normalizeEmail(String(data.get("email") ?? ""));
    const phones = splitList(String(data.get("phones") ?? ""));
    const role = (isSelf ? member.role : String(data.get("role"))) as UserRole;
    const password = String(data.get("password") ?? "");
    const others = members.filter((m) => m.id !== member?.id);

    const problem = (() => {
      if (!name) return "Enter the member's name.";
      if (!EMAIL.test(email)) return "Enter a valid email address. Members sign in with it.";
      if (others.some((m) => m.email === email)) return `${email} is already used by another member.`;
      const badPhone = phones.find((p) => !canonicalPhone(p));
      if (badPhone) return `"${badPhone}" is not a valid phone number.`;
      const taken = phones.find((p) => others.some((m) => m.phones.some((o) => canonicalPhone(o) === canonicalPhone(p))));
      if (taken) return `Phone ${taken} already belongs to another member.`;
      if (!member && !password) return "Set a sign-in password for the new member.";
      if (password && password.length < MIN_PASSWORD) return `Passwords need at least ${MIN_PASSWORD} characters.`;
      return null;
    })();
    if (problem) {
      setError(problem);
      return;
    }

    setSaving(true);
    const credentials = password
      ? await passwordFields(password)
      : { passwordHash: member?.passwordHash ?? "", passwordSalt: member?.passwordSalt ?? "" };
    saveMember({
      id: member?.id ?? newMemberId(),
      memberNo: member?.memberNo ?? nextMemberNo(members),
      aliases: member?.aliases ?? [],
      name,
      email,
      phones,
      role,
      ...credentials,
    });
    setSaving(false);
    setError(null);
    form.reset();
    onDone();
  };

  return (
    <form key={member?.id ?? "new"} onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <TextField label="Full name" name="name" defaultValue={member?.name} placeholder="e.g. Banumba Paul" required />
      <TextField
        label="Email"
        name="email"
        type="email"
        defaultValue={member?.email}
        placeholder="name@example.com"
        hint="Used to sign in."
        autoComplete="off"
        required
      />
      <TextField
        label="Phone numbers"
        name="phones"
        defaultValue={member?.phones.join(", ")}
        placeholder="0772 100 201, +256 701 220 330"
        hint="Separate several numbers with commas. Used to recognise their bank transactions."
      />
      <div>
        <label htmlFor="member-role" className="block text-sm font-medium text-ink">
          Role
        </label>
        <select
          id="member-role"
          name="role"
          defaultValue={member?.role ?? "member"}
          disabled={isSelf}
          className="mt-1.5 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20 disabled:bg-canvas disabled:text-muted"
        >
          <option value="member">Member — sees their own accounts</option>
          <option value="admin">Admin — can also manage members and imports</option>
        </select>
        {isSelf && <p className="mt-1 text-xs text-muted">You cannot change your own role.</p>}
      </div>
      {!member && (
        <TextField
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          hint={`At least ${MIN_PASSWORD} characters. Share it with the member privately.`}
          required
        />
      )}
      {error && (
        <p role="alert" className="rounded-md bg-gold-100 px-3 py-2 text-sm text-navy-900">
          {error}
        </p>
      )}
      <div className="flex gap-3">
        <Button type="submit" icon={member ? "check" : "plus"} disabled={saving}>
          {member ? "Save changes" : "Add member"}
        </Button>
        {member && (
          <Button variant="secondary" onClick={onDone}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
