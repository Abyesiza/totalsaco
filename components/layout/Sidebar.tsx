import { BrandMark } from "@/components/layout/BrandMark";
import { NavLinks } from "@/components/layout/NavLinks";
import type { NavItem } from "@/types";

interface SidebarProps {
  items: NavItem[];
}

export function Sidebar({ items }: SidebarProps) {
  return (
    <aside className="sticky top-0 hidden h-screen w-20 shrink-0 flex-col bg-navy-900 text-white print:hidden md:flex lg:w-64">
      <div className="flex h-16 shrink-0 items-center justify-center border-b border-navy-800 px-4 lg:justify-start lg:px-6">
        <BrandMark labelClassName="md:max-lg:hidden" />
      </div>

      <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-4">
        <NavLinks items={items} collapsible />
      </nav>
    </aside>
  );
}
