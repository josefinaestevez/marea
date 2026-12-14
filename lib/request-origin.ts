import type { NextRequest } from "next/server";

/** The site's public origin for this request. Next's internal URL can use the listener hostname rather than the public host. */
export function requestOrigin(request: NextRequest) {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? request.nextUrl.host;
  return new URL(`${request.nextUrl.protocol}//${host}`);
}

/** Whether a cookie-authenticated request came from the site's own pages: browsers send Origin on POST and DELETE. */
export function isSameOrigin(request: NextRequest) {
  return request.headers.get("origin") === requestOrigin(request).origin;
}
