import { ArrowLeft, KeyRound } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { AuthCard } from "@/features/auth/presentation/auth-card";
import { AuthHeader } from "@/features/auth/presentation/auth-header";
import { RecoverForm } from "@/features/auth/presentation/recover-form";
import { redirectAuthenticatedVisitor } from "@/features/auth/presentation/redirect-authenticated-visitor";
import { TextLink } from "@/shared/presentation/components/text-link";
import { routes } from "@/shared/presentation/routes";

export const instant = false;

export default async function RecoverPage() {
  await redirectAuthenticatedVisitor();

  const authTranslations = await getTranslations("auth");

  return (
    <AuthCard label={authTranslations("recover.title")}>
      <AuthHeader
        icon={<KeyRound size={20} aria-hidden="true" />}
        title={authTranslations("recover.title")}
        description={authTranslations("recover.subtitle")}
        className="mb-6"
      />

      <RecoverForm />

      <div className="mt-6 flex justify-center border-t border-outline-variant pt-4">
        <TextLink href={routes.auth.login()} tone="muted">
          <ArrowLeft size={16} aria-hidden="true" />
          {authTranslations("recover.backToLogin")}
        </TextLink>
      </div>
    </AuthCard>
  );
}
