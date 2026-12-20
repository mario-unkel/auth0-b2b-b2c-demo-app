import type { NextRequest } from "next/server";
import { auth0 } from "@/lib/auth0";

/**
 * Next.js 16 Request Proxy for Auth0
 *
 * How this fits into the Auth0 architecture:
 * 1. Auto-Mounted Auth Endpoints: Automatically serves `/auth/login`, `/auth/logout`,
 *    `/auth/callback`, and `/auth/profile` without manual App Router route files.
 * 2. Universal Components BFF Proxy (`/me/*` and `/my-org/*`):
 *    - When `UserMFAManagement` or `UserPasskeyManagement` makes a request to `/me/...`,
 *      this middleware intercepts it, exchanges the server-stored MRRT refresh token
 *      for a My Account API access token (`https://<AUTH0_DOMAIN>/me/`) with the
 *      required `*:me:authentication_methods` / `read:me:factors` scopes, attaches the
 *      Bearer/DPoP header, and forwards the request to Auth0.
 *    - When B2B delegated admin components call `/my-org/...`, this exact same proxy
 *      mints an Organization-scoped My Organization API token (`https://<AUTH0_DOMAIN>/my-org/`).
 */
export async function proxy(request: NextRequest) {
  return await auth0.middleware(request);
}

export const config = {
  /*
   * Match all application routes (including `/auth/*`, `/me/*`, and `/my-org/*`)
   * while skipping static Next.js build assets and public metadata files.
   */
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};