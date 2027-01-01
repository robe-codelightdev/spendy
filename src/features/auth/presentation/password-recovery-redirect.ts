import { routes } from "@/shared/presentation/routes";

export function buildPasswordRecoveryRedirectUrl(appOrigin: string): string {
  return `${appOrigin}${routes.auth.callback({
    next: routes.auth.resetPassword(),
  })}`;
}
