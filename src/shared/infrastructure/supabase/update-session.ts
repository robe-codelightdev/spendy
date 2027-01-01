import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

import {
  buildRequestPathname,
  REQUEST_PATHNAME_HEADER,
} from "../request-pathname";
import { REQUEST_ID_HEADER, resolveRequestId } from "../request-id";
import { getSupabasePublicConfig } from "./config";

export type UpdateSupabaseSessionOptions = {
  pathname?: string;
  requestId?: string;
};

export async function updateSupabaseSession(
  request: NextRequest,
  options: UpdateSupabaseSessionOptions = {},
): Promise<NextResponse> {
  const pathname = options.pathname ?? buildRequestPathname(request.nextUrl);
  const requestId =
    options.requestId ?? resolveRequestId(request.headers.get(REQUEST_ID_HEADER));

  const createNextResponse = (): NextResponse => {
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set(REQUEST_PATHNAME_HEADER, pathname);
    requestHeaders.set(REQUEST_ID_HEADER, requestId);
    const response = NextResponse.next({ request: { headers: requestHeaders } });
    response.headers.set(REQUEST_ID_HEADER, requestId);
    return response;
  };

  let response = createNextResponse();
  const { url, publishableKey } = getSupabasePublicConfig();

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }

        response = createNextResponse();

        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }

        for (const [key, value] of Object.entries(headers)) {
          response.headers.set(key, value);
        }
      },
    },
  });

  await supabase.auth.getClaims();

  return response;
}
