interface AvatarProps {
  initials: string;
  label?: string;
  size?: "sm" | "md" | "lg";
}

const sizes: Record<NonNullable<AvatarProps["size"]>, string> = {
  sm: "h-8 w-8 text-xs",
  md: "h-9 w-9 text-sm",
  lg: "h-14 w-14 text-lg",
};

export function Avatar({ initials, label, size = "md" }: AvatarProps) {
  return (
    <span
      title={label}
      className={`grid shrink-0 place-items-center rounded-full bg-navy-700 font-semibold text-white ${sizes[size]}`}
    >
      {initials}
    </span>
  );
}
