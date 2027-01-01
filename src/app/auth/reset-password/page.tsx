import { ArrowLeft, LockKeyhole, ShieldAlert } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { AuthCard } from "@/features/auth/presentation/auth-card";
import { AuthHeader } from "@/features/auth/presentation/auth-header";
import { ResetPasswordForm } from "@/features/auth/presentation/reset-password-form";
import { getOptionalAuthenticatedUser } from "@/features/auth/presentation/require-authenticated-user";
import { Button } from "@/shared/presentation/components/button";
import { TextLink } from "@/shared/presentation/components/text-link";
import { routes } from "@/shared/presentation/routes";

export const instant = false;

export default async function ResetPasswordPage() {
  const user = await getOptionalAuthenticatedUser();
  const authTranslations = await getTranslations("auth");

  if (!user) {
    return (
      <AuthCard label={authTranslations("resetPassword.expiredTitle")}>
        <AuthHeader
          icon={<ShieldAlert size={20} aria-hidden="true" />}
          title={authTranslations("resetPassword.expiredTitle")}
          description={authTranslations("resetPassword.expiredDescription")}
          tone="error"
        />

        <Button
          href={routes.auth.recover()}
          variant="primary"
          fullWidth
          className="mt-6"
        >
          {authTranslations("resetPassword.expiredCta")}
        </Button>

        <div className="mt-6 flex justify-center border-t border-outline-variant pt-4">
          <TextLink href={routes.auth.login()} tone="muted">
            <ArrowLeft size={16} aria-hidden="true" />
            {authTranslations("resetPassword.backToLogin")}
          </TextLink>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard label={authTranslations("resetPassword.title")}>
      <AuthHeader
        icon={<LockKeyhole size={20} aria-hidden="true" />}
        title={authTranslations("resetPassword.title")}
        description={authTranslations("resetPassword.subtitle")}
        className="mb-6"
      />

      <ResetPasswordForm />
    </AuthCard>
  );
}
