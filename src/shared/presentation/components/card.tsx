import type { HTMLAttributes } from "react";
import { twMerge } from "tailwind-merge";

type CardElement = "div" | "section" | "article";

export type CardProps = Omit<HTMLAttributes<HTMLElement>, "className"> & {
  as?: CardElement;
  className?: string;
};

const cardBaseClassName =
  "rounded-lg border border-outline-variant bg-surface-container p-6 sm:p-8";

export function Card({
  as: Component = "div",
  className,
  ...props
}: CardProps) {
  return (
    <Component
      {...props}
      className={twMerge(cardBaseClassName, className)}
    />
  );
}
