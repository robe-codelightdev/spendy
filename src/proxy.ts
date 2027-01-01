import type { NextRequest } from "next/server";

import { runWithRequestContext } from "@/shared/infrastructure/observability/request-context";
import { REQUEST_ID_HEADER, resolveRequestId } from "@/shared/infrastructure/request-id";
import { buildRequestPathname } from "@/shared/infrastructure/request-pathname";
import { updateSupabaseSession } from "@/shared/infrastructure/supabase/update-session";

export async function proxy(request: NextRequest) {
  const requestId = resolveRequestId(request.headers.get(REQUEST_ID_HEADER));

  return runWithRequestContext(requestId, () =>
    updateSupabaseSession(request, {
      pathname: buildRequestPathname(request.nextUrl),
      requestId,
    }),
  );
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
