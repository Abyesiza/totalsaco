import type { ReactNode } from "react";

export type BadgeTone = "neutral" | "info" | "accent";

interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
}

const tones: Record<BadgeTone, string> = {
  neutral: "bg-canvas text-muted ring-line",
  info: "bg-navy-50 text-navy-800 ring-navy-50",
  accent: "bg-gold-100 text-navy-900 ring-gold-400",
};

export function Badge({ children, tone = "neutral" }: BadgeProps) {
  return (
    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${tones[tone]}`}>
      {children}
    </span>
  );
}
