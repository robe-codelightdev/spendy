import type { ReactNode } from "react";
import { twMerge } from "tailwind-merge";

export type AuthHeaderTone = "primary" | "error";

type AuthHeaderProps = {
  icon: ReactNode;
  title: string;
  description?: string;
  tone?: AuthHeaderTone;
  className?: string;
};

const iconToneClassNames: Record<AuthHeaderTone, string> = {
  primary: "bg-primary-container/60 text-primary",
  error: "bg-error-container/60 text-error",
};

export function AuthHeader({
  icon,
  title,
  description,
  tone = "primary",
  className,
}: AuthHeaderProps) {
  return (
    <div className={twMerge("flex flex-col gap-1", className)}>
      <div
        className={twMerge(
          "mb-2 flex h-10 w-10 items-center justify-center rounded-full",
          iconToneClassNames[tone],
        )}
      >
        <span aria-hidden="true" className="flex items-center justify-center">
          {icon}
        </span>
      </div>
      <h1 className="text-2xl font-bold tracking-tight text-on-surface">
        {title}
      </h1>
      {description ? (
        <p className="text-sm text-on-surface-variant">{description}</p>
      ) : null}
    </div>
  );
}
