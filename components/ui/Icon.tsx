import type { IconName } from "@/types";

interface IconProps {
  name: IconName;
  className?: string;
  filled?: boolean;
}

const paths: Record<IconName, string> = {
  overview: "M3 12l9-8 9 8M5 10v10h5v-6h4v6h5V10",
  accounts: "M3 7h18v12H3zM3 11h18M7 15h4",
  loans: "M12 3v18M17 7H9.5a3 3 0 000 6h5a3 3 0 010 6H6",
  statements: "M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6",
  profile: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0",
  search: "M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4",
  filter: "M3 5h18l-7 8.5V19l-4 2v-7.5z",
  menu: "M4 6h16M4 12h16M4 18h16",
  close: "M6 6l12 12M18 6L6 18",
  sortAsc: "M12 19V5M6 11l6-6 6 6",
  sortDesc: "M12 5v14M6 13l6 6 6-6",
  sortNone: "M8 9l4-4 4 4M8 15l4 4 4-4",
  download: "M12 4v11M7 10l5 5 5-5M5 20h14",
  print: "M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z",
  arrowRight: "M5 12h14M13 6l6 6-6 6",
  chevronDown: "M6 9l6 6 6-6",
  signOut: "M9 4H5v16h4M14 8l4 4-4 4M18 12H9",
  plus: "M12 5v14M5 12h14",
  upload: "M12 16V4M7 9l5-5 5 5M5 20h14",
  alert: "M12 3l10 18H2zM12 10v5M12 18h.01",
  check: "M5 12.5l4.5 4.5L19 7",
  members: "M9 11a4 4 0 100-8 4 4 0 000 8zM2 21a7 7 0 0114 0M16 3.5a4 4 0 010 7.5M18 14a6 6 0 014 7",
  edit: "M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4",
  key: "M7 15a4 4 0 110-8 4 4 0 010 8zM11 11h10M17 11v3M20 11v2",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6",
  shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
};

export function Icon({ name, className = "h-5 w-5", filled = false }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d={paths[name]} />
    </svg>
  );
}
