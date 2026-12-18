"use client";

import { useMemo, useState } from "react";
import { PasswordForm } from "@/components/auth/PasswordForm";
import { MemberForm } from "@/components/admin/MemberForm";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageShell } from "@/components/ui/PageShell";
import { formatSigned } from "@/lib/format";
import { summarizeLedger, useLedger } from "@/lib/ledger/store";
import { normalizeText } from "@/lib/members/match";
import { minorUnitsToMajorNumber } from "@/lib/statement-import/extract";
import { deleteMember, useMembers, useSession } from "@/lib/members/store";
import type { CircleMember } from "@/types/members";

export function MembersManager() {
  const members = useMembers();
  const session = useSession();
  const currentUserId = session.status === "signed-in" ? session.user.id : null;
  const adminCount = members.filter((m) => m.role === "admin").length;
  const ledger = useLedger();
  const balances = useMemo(
    () =>
      new Map(
        summarizeLedger(ledger, members)
          .filter((t) => t.memberId && t.entryCount > 0)
          .map((t) => [t.memberId, minorUnitsToMajorNumber(t.creditsMinor - t.debitsMinor)]),
      ),
    [ledger, members],
  );
  const [editing, setEditing] = useState<CircleMember | null>(null);
  const [passwordFor, setPasswordFor] = useState<CircleMember | null>(null);
  const [query, setQuery] = useState("");

  const visible = useMemo(() => {
    const needle = normalizeText(query);
    const digits = query.replace(/\D/g, "");
    return [...members]
      .filter((m) => {
        if (!needle) return true;
        const haystack = normalizeText(`${m.memberNo} ${m.name} ${m.email}`);
        return haystack.includes(needle) || (digits.length >= 3 && m.phones.some((p) => p.replace(/\D/g, "").includes(digits)));
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [members, query]);

  const canDelete = (member: CircleMember) =>
    member.id !== currentUserId && !(member.role === "admin" && adminCount <= 1);

  const onDelete = (member: CircleMember) => {
    if (!canDelete(member)) return;
    if (window.confirm(`Remove ${member.name} from the circle?`)) {
      deleteMember(member.id);
      if (editing?.id === member.id) setEditing(null);
    }
  };

  return (
    <PageShell>
      <PageHeader
        eyebrow="Circle"
        title="Members"
        description="Sign-in accounts for the circle. Names and phone numbers are also used to find who owns each statement transaction."
      />

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 sm:gap-6 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <section
          aria-label="Member list"
          className="flex min-h-[24rem] min-w-0 flex-col overflow-hidden rounded-lg border border-line bg-white xl:order-1"
        >
          <div className="flex flex-col gap-3 border-b border-line px-4 py-3 sm:flex-row sm:items-center sm:px-5">
            <label className="relative flex-1 sm:max-w-xs">
              <span className="sr-only">Search members</span>
              <Icon name="search" className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search name, email or phone"
                className="w-full rounded-md border border-line bg-white py-1.5 pl-8 pr-3 text-sm focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/20"
              />
            </label>
            <span className="text-sm text-muted sm:ml-auto" aria-live="polite">
              Showing <span className="font-medium tabular-nums text-ink">{visible.length}</span> of{" "}
              <span className="tabular-nums">{members.length}</span>
            </span>
          </div>

          <div className="min-h-0 flex-1 overflow-auto">
            <table className="w-full min-w-[56rem] text-sm">
              <thead className="sticky top-0 z-10 bg-canvas text-left text-xs text-muted">
                <tr>
                  <th className="px-4 py-2.5 font-medium sm:px-5">Name</th>
                  <th className="px-4 py-2.5 font-medium">Email</th>
                  <th className="px-4 py-2.5 font-medium">Phones</th>
                  <th className="px-4 py-2.5 font-medium">Role</th>
                  <th className="px-4 py-2.5 font-medium">Sign-in</th>
                  <th className="px-4 py-2.5 text-right font-medium">Posted net</th>
                  <th className="px-4 py-2.5 sm:px-5">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {visible.map((m) => (
                  <tr key={m.id} className={editing?.id === m.id || passwordFor?.id === m.id ? "bg-navy-50" : "hover:bg-canvas"}>
                    <td className="px-4 py-3 sm:px-5">
                      <span className="block font-medium text-ink">{m.name}</span>
                      <span className="text-xs tabular-nums text-muted">No. {m.memberNo}</span>
                    </td>
                    <td className="px-4 py-3 text-muted">{m.email || "—"}</td>
                    <td className="px-4 py-3 tabular-nums text-muted">
                      {m.phones.length
                        ? m.phones.map((p) => (
                            <span key={p} className="block whitespace-nowrap">
                              {p}
                            </span>
                          ))
                        : "—"}
                    </td>
                    <td className="px-4 py-3">
                      {m.role === "admin" ? (
                        <span className="rounded-full bg-gold-100 px-2 py-0.5 text-xs font-semibold text-navy-900 ring-1 ring-gold-400">
                          Admin
                        </span>
                      ) : (
                        <span className="rounded-full bg-navy-50 px-2 py-0.5 text-xs font-medium text-navy-800">Member</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {m.passwordHash ? (
                        <span className="inline-flex items-center gap-1 text-navy-800">
                          <Icon name="check" className="h-3.5 w-3.5" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-muted">
                          <Icon name="alert" className="h-3.5 w-3.5 text-gold-500" />
                          No password
                        </span>
                      )}
                    </td>
                    <td className="num whitespace-nowrap px-4 py-3 font-medium text-navy-900">
                      {balances.has(m.id) ? formatSigned(balances.get(m.id) ?? 0) : <span className="text-muted">—</span>}
                    </td>
                    <td className="px-4 py-3 sm:px-5">
                      <span className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(null);
                            setPasswordFor(m);
                          }}
                          aria-label={`Change password for ${m.name}`}
                          title="Change password"
                          className="rounded-md p-1.5 text-navy-700 hover:bg-navy-50"
                        >
                          <Icon name="key" className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPasswordFor(null);
                            setEditing(m);
                          }}
                          title="Edit details"
                          aria-label={`Edit ${m.name}`}
                          className="rounded-md p-1.5 text-navy-700 hover:bg-navy-50"
                        >
                          <Icon name="edit" className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(m)}
                          disabled={!canDelete(m)}
                          aria-label={`Remove ${m.name}`}
                          title={canDelete(m) ? undefined : "You cannot remove yourself or the last admin"}
                          className="rounded-md p-1.5 text-muted hover:bg-canvas hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Icon name="trash" className="h-4 w-4" />
                        </button>
                      </span>
                    </td>
                  </tr>
                ))}
                {visible.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-muted">
                      {members.length ? "No members match this search." : "No members yet. Add the first one."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <div className="flex min-w-0 flex-col gap-4 sm:gap-6 xl:order-2">
          <Card title="Add member">
            <MemberForm member={null} members={members} currentUserId={currentUserId} onDone={() => {}} />
          </Card>
        </div>
      </div>

      <Modal
        open={passwordFor !== null}
        onClose={() => setPasswordFor(null)}
        title={passwordFor ? `Change password for ${passwordFor.name}` : ""}
        description={
          passwordFor?.passwordHash ? "Replaces their current password." : "They cannot sign in until a password is set."
        }
      >
        {passwordFor && (
          <PasswordForm
            key={passwordFor.id}
            memberId={passwordFor.id}
            onDone={() => setPasswordFor(null)}
            onCancel={() => setPasswordFor(null)}
          />
        )}
      </Modal>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing ? `Edit ${editing.name}` : ""}>
        {editing && (
          <MemberForm member={editing} members={members} currentUserId={currentUserId} onDone={() => setEditing(null)} />
        )}
      </Modal>
    </PageShell>
  );
}
