import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";

import { requireAuthenticatedUser } from "@/features/auth/presentation/require-authenticated-user";
import { REQUEST_PATHNAME_HEADER } from "@/shared/infrastructure/request-pathname";

export const instant = false;

export default async function ProtectedLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const requestHeaders = await headers();
  await requireAuthenticatedUser(requestHeaders.get(REQUEST_PATHNAME_HEADER));
  const commonTranslations = await getTranslations("common");

  return (
    <div className="flex min-h-screen w-full flex-1 flex-col bg-surface text-on-surface">
      <header className="border-b border-outline-variant px-4 py-4 sm:px-6">
        <div className="mx-auto flex w-full max-w-3xl items-center">
          <span className="text-lg font-bold tracking-tight text-on-surface">
            {commonTranslations("brandName")}
          </span>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-8 sm:px-6">
        {children}
      </main>
    </div>
  );
}
