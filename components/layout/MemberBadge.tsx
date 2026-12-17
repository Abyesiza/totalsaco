import { fullName, initials } from "@/lib/format";
import type { Member } from "@/types";

interface MemberBadgeProps {
  member: Member;
  collapsible?: boolean;
}

export function MemberBadge({ member, collapsible = false }: MemberBadgeProps) {
  return (
    <div className={`flex items-center gap-3 ${collapsible ? "md:max-lg:justify-center" : ""}`}>
      <span
        title={fullName(member)}
        className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-navy-700 text-sm font-semibold text-white"
      >
        {initials(member)}
      </span>
      <div className={`min-w-0 text-sm ${collapsible ? "md:max-lg:hidden" : ""}`}>
        <p className="truncate font-medium text-white">{fullName(member)}</p>
        <p className="text-xs text-navy-50/70">Member {member.id}</p>
      </div>
    </div>
  );
}
