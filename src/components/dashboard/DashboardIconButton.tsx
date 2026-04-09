"use client";

import { ButtonHTMLAttributes } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";


const base =
"inline-flex shrink-0 items-center justify-center rounded-none transition-[color,background-color,border-color,opacity] duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary-container/45 focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:shrink-0";

const dashboardIconButtonVariants = cva(base, {
  variants: {
    variant: {

      primary:
      "h-10 w-10 border border-primary-container/40 bg-primary-container/[0.14] text-primary-fixed hover:border-primary-container/65 hover:bg-primary-container/[0.22]",

      primarySoft:
      "h-10 w-10 border border-primary-container/28 bg-primary-container/[0.08] text-primary-fixed/95 hover:border-primary-container/45 hover:bg-primary-container/[0.16]",

      rowEdit:
      "h-9 w-9 border border-transparent text-on-surface-variant hover:border-outline/50 hover:bg-white/[0.05] hover:text-on-background",

      rowDelete:
      "h-9 w-9 border border-transparent text-error hover:border-error/30 hover:bg-error-container/[0.12] hover:text-on-error-container",

      rowPreview:
      "h-9 w-9 border border-transparent text-tertiary hover:border-tertiary/35 hover:bg-tertiary/10 hover:text-cyan-50",

      outline:
      "h-10 w-10 border border-outline/45 bg-transparent text-on-surface-variant hover:border-outline-variant/70 hover:bg-white/[0.04] hover:text-on-background",

      destructive:
      "h-10 w-10 border border-error-container/55 bg-error-container/[0.12] text-on-error-container hover:border-error-container/80 hover:bg-error-container/[0.2]"
    }
  },
  defaultVariants: { variant: "primary" }
});

export type DashboardIconButtonProps = {
  icon: IconDefinition;

  label: string;
  iconClassName?: string;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> &
VariantProps<typeof dashboardIconButtonVariants>;

export function DashboardIconButton({
  icon,
  label,
  variant = "primary",
  className,
  iconClassName = "w-3.5 h-3.5",
  type = "button",
  ...props
}: DashboardIconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(dashboardIconButtonVariants({ variant }), className)}
      {...props}>
      
      <FontAwesomeIcon icon={icon} className={iconClassName} />
    </button>);

}
