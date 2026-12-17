import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import type { IconName } from "@/types";

export type ButtonVariant = "primary" | "secondary" | "accent" | "link";

interface ButtonStyleProps {
  children: ReactNode;
  variant?: ButtonVariant;
  icon?: IconName;
  iconPosition?: "start" | "end";
  className?: string;
}

interface ButtonProps
  extends ButtonStyleProps,
    Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children"> {}

interface ButtonLinkProps extends ButtonStyleProps {
  href: string;
}

const variants: Record<ButtonVariant, string> = {
  primary: "rounded-md bg-navy-900 px-4 py-2 text-white hover:bg-navy-800",
  secondary: "rounded-md border border-line bg-white px-4 py-2 text-navy-900 hover:bg-navy-50",
  accent: "rounded-md bg-gold-500 px-4 py-2 font-semibold text-navy-900 hover:bg-gold-400",
  link: "text-navy-700 hover:underline",
};

function buttonClasses(variant: ButtonVariant, className: string): string {
  return `inline-flex items-center justify-center gap-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`;
}

function ButtonContent({ children, icon, iconPosition = "start" }: ButtonStyleProps) {
  const iconNode = icon ? <Icon name={icon} className="h-4 w-4 shrink-0" /> : null;
  return (
    <>
      {iconPosition === "start" && iconNode}
      {children}
      {iconPosition === "end" && iconNode}
    </>
  );
}

export function Button({
  children,
  variant = "primary",
  icon,
  iconPosition,
  className = "",
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button type={type} {...rest} className={buttonClasses(variant, className)}>
      <ButtonContent icon={icon} iconPosition={iconPosition}>
        {children}
      </ButtonContent>
    </button>
  );
}

export function ButtonLink({
  children,
  href,
  variant = "primary",
  icon,
  iconPosition,
  className = "",
}: ButtonLinkProps) {
  return (
    <Link href={href} className={buttonClasses(variant, className)}>
      <ButtonContent icon={icon} iconPosition={iconPosition}>
        {children}
      </ButtonContent>
    </Link>
  );
}
