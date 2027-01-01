import Link from "next/link";
import type { AnchorHTMLAttributes } from "react";
import { twMerge } from "tailwind-merge";

export type TextLinkTone = "primary" | "muted";

export type TextLinkProps = Omit<
  AnchorHTMLAttributes<HTMLAnchorElement>,
  "className" | "href"
> & {
  href: string;
  tone?: TextLinkTone;
  className?: string;
};

const textLinkBaseClassName =
  "inline-flex items-center gap-1.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

const textLinkToneClassNames: Record<TextLinkTone, string> = {
  primary: "text-primary hover:underline",
  muted: "text-on-surface-variant hover:text-on-surface",
};

export function TextLink({
  href,
  tone = "primary",
  className,
  ...props
}: TextLinkProps) {
  return (
    <Link
      {...props}
      href={href}
      className={twMerge(
        textLinkBaseClassName,
        textLinkToneClassNames[tone],
        className,
      )}
    />
  );
}
