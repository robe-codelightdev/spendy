import type { ReactNode } from "react";

import { Card } from "@/shared/presentation/components/card";

type AuthCardProps = {
  label: string;
  children: ReactNode;
  className?: string;
};

export function AuthCard({ label, children, className }: AuthCardProps) {
  const cardClassName = ["w-full max-w-md", className]
    .filter(Boolean)
    .join(" ");

  return (
    <Card as="section" aria-label={label} className={cardClassName}>
      {children}
    </Card>
  );
}
