import * as React from "react";
import { cn } from "@/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";

const badgeVariants = cva(
  "inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring",
  {
    variants: {
      variant: {
        default: "border-transparent bg-[var(--accent)] text-white shadow",
        secondary: "border-transparent bg-[var(--surface2)] text-[var(--foreground)]",
        destructive: "border-transparent bg-[var(--crit)] text-white shadow",
        outline: "text-[var(--foreground)]",
        ok: "border-transparent bg-[var(--ok)]/15 text-[var(--ok)]",
        warn: "border-transparent bg-[var(--warn)]/15 text-[var(--warn)]",
        crit: "border-transparent bg-[var(--crit)]/15 text-[var(--crit)]",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
