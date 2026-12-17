"use client";

import { Button, type ButtonVariant } from "@/components/ui/Button";

interface PrintButtonProps {
  label?: string;
  variant?: ButtonVariant;
}

export function PrintButton({ label = "Print", variant = "secondary" }: PrintButtonProps) {
  return (
    <Button variant={variant} icon="print" onClick={() => window.print()}>
      {label}
    </Button>
  );
}
