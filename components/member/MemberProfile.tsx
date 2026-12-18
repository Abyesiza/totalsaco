"use client";

import { useState } from "react";
import { PasswordForm } from "@/components/auth/PasswordForm";
import { initialsOf } from "@/components/layout/UserMenu";
import { Amount } from "@/components/ui/Amount";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { KeyValueList } from "@/components/ui/KeyValueList";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageShell } from "@/components/ui/PageShell";
import { useMemberStatement } from "@/lib/ledger/member";

export function MemberProfile() {
  const { user, balance, lines } = useMemberStatement();
  const [changingPassword, setChangingPassword] = useState(false);
  if (!user) return null;

  return (
    <PageShell>
      <PageHeader
        leading={<Avatar initials={initialsOf(user.name)} size="lg" />}
        eyebrow={`Member ${user.memberNo}`}
        title={user.name}
        description={user.email}
        actions={
          <Button variant="secondary" icon="key" onClick={() => setChangingPassword(true)}>
            Change password
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2">
        <Card title="Personal details">
          <KeyValueList
            items={[
              { label: "Name", value: user.name },
              { label: "Email", value: <span className="break-all">{user.email}</span> },
              {
                label: user.phones.length > 1 ? "Phones" : "Phone",
                value: user.phones.length ? user.phones.map((p) => <span key={p} className="block">{p}</span>) : "—",
              },
            ]}
          />
          <p className="mt-auto pt-5 text-xs text-muted">To change these details, contact your SACCO administrator.</p>
        </Card>

        <Card title="Membership">
          <KeyValueList
            items={[
              { label: "Status", value: <Badge tone="info">Active</Badge> },
              { label: "Member number", value: user.memberNo },
              { label: "Role", value: user.role === "admin" ? "Administrator" : "Member" },
              { label: "Transactions", value: lines.length.toLocaleString() },
              { label: "Balance", value: <Amount value={balance} />, emphasis: true },
            ]}
          />
        </Card>
      </div>

      <Modal open={changingPassword} onClose={() => setChangingPassword(false)} title="Change password">
        <PasswordForm memberId={user.id} requireCurrent onCancel={() => setChangingPassword(false)} />
      </Modal>
    </PageShell>
  );
}
