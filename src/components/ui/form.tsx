"use client";

import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { buttonDanger, buttonPrimary, buttonSecondary, cn } from "./primitives";

const VARIANTS = {
  primary: buttonPrimary,
  secondary: buttonSecondary,
  danger: buttonDanger,
} as const;

export function SubmitButton({
  children,
  name,
  value,
  pendingLabel = "Menyimpan...",
  disabled = false,
  variant = "primary",
  className,
  unstyled = false,
}: {
  children: ReactNode;
  name?: string;
  value?: string;
  pendingLabel?: string;
  disabled?: boolean;
  variant?: keyof typeof VARIANTS;
  className?: string;
  unstyled?: boolean;
}) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending || disabled}
      aria-busy={pending}
      className={cn(!unstyled && VARIANTS[variant], className)}
    >
      {pending ? <><Loader2 aria-hidden="true" size={16} className="shrink-0 animate-spin motion-reduce:animate-none"/>{pendingLabel}</> : children}
    </button>
  );
}
