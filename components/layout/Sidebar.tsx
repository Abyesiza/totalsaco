import { BrandMark } from "@/components/layout/BrandMark";
import { MemberBadge } from "@/components/layout/MemberBadge";
import { NavLinks } from "@/components/layout/NavLinks";
import type { Member, NavItem } from "@/types";

interface SidebarProps {
  items: NavItem[];
  member: Member;
}

export function Sidebar({ items, member }: SidebarProps) {
  return (
    <aside className="sticky top-0 hidden h-screen w-20 shrink-0 flex-col bg-navy-900 text-white print:hidden md:flex lg:w-64">
      <div className="flex justify-center px-4 py-6 lg:justify-start lg:px-6">
        <BrandMark labelClassName="md:max-lg:hidden" />
      </div>

      <nav aria-label="Main" className="flex-1 px-3">
        <NavLinks items={items} collapsible />
      </nav>

      <div className="border-t border-navy-800 px-4 py-5 lg:px-6">
        <MemberBadge member={member} collapsible />
      </div>
    </aside>
  );
}
