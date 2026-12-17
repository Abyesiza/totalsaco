import type { Metadata } from "next";
import { Amount } from "@/components/ui/Amount";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { KeyValueList } from "@/components/ui/KeyValueList";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageShell } from "@/components/ui/PageShell";
import { accounts, member } from "@/lib/data";
import { formatDate, fullName, initials } from "@/lib/format";

export const metadata: Metadata = {
  title: "Profile",
};

export default function ProfilePage() {
  const shareCapital = accounts.find((a) => a.type === "Share capital");

  return (
    <PageShell>
      <PageHeader
        leading={<Avatar initials={initials(member)} size="lg" />}
        eyebrow={`Member ${member.id}`}
        title={fullName(member)}
        description={`Member since ${formatDate(member.joinedOn)}`}
        actions={<Button variant="secondary">Edit profile</Button>}
      />

      <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 2xl:grid-cols-4">
        <Card title="Personal details">
          <KeyValueList
            items={[
              { label: "First name", value: member.firstName },
              { label: "Last name", value: member.lastName },
              { label: "Email", value: <span className="break-all">{member.email}</span> },
              { label: "Phone", value: member.phone },
            ]}
          />
        </Card>

        <Card title="Membership">
          <KeyValueList
            items={[
              { label: "Status", value: <Badge tone="info">Active</Badge> },
              { label: "Member number", value: member.id },
              { label: "Branch", value: member.branch },
              { label: "Joined", value: formatDate(member.joinedOn) },
              ...(shareCapital
                ? [{ label: "Share capital", value: <Amount value={shareCapital.balance} />, emphasis: true }]
                : []),
            ]}
          />
        </Card>

        <Card title="Next of kin">
          <KeyValueList
            items={[
              { label: "Name", value: member.nextOfKin.name },
              { label: "Relationship", value: member.nextOfKin.relationship },
              { label: "Phone", value: member.nextOfKin.phone },
            ]}
          />
        </Card>

        <Card title="Security">
          <KeyValueList
            items={[
              { label: "Password changed", value: formatDate(member.passwordChangedOn) },
              {
                label: "Two-step verification",
                value: <Badge tone={member.twoStepEnabled ? "info" : "accent"}>{member.twoStepEnabled ? "On" : "Off"}</Badge>,
              },
            ]}
          />
          <div className="mt-auto flex flex-wrap gap-3 pt-5">
            <Button variant="secondary">Change password</Button>
          </div>
        </Card>
      </div>
    </PageShell>
  );
}
