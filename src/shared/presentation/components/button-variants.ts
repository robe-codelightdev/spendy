import { twMerge } from "tailwind-merge";

export type ButtonVariant = "primary" | "secondary" | "active";
export type ButtonSize = "sm" | "md";

type ButtonClassNameOptions = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
};

const baseClassName =
  "inline-flex items-center justify-center gap-2 rounded-md font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-60";

const variantClassNames: Record<ButtonVariant, string> = {
  primary: "bg-primary text-on-primary hover:bg-on-primary-container",
  secondary:
    "border border-outline-variant bg-surface-container text-on-surface hover:border-primary/50",
  active:
    "border border-primary/25 bg-primary-container/50 text-primary",
};

const sizeClassNames: Record<ButtonSize, string> = {
  sm: "px-4 py-2 text-sm",
  md: "px-6 py-2.5 text-sm",
};

export function buttonClassName({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
}: ButtonClassNameOptions = {}): string {
  return twMerge(
    baseClassName,
    variantClassNames[variant],
    sizeClassNames[size],
    fullWidth ? "w-full" : undefined,
    className,
  );
}
