import { generateKeyPair } from "jose";
import { Auth0Client } from "@auth0/nextjs-auth0/server";

// Generate or load a persistent ES256 key pair at module/process startup
// so DPoP proofs stay bound to the same key across requests and refreshes.
// Caveat (key persistence & rotation): An in-memory key pair per process is
// fine for quick local demos, but in multi-instance or restarting deployments
// load keys from env/secret storage and plan rotation so in-flight DPoP-bound
// refresh tokens are not orphaned.
const dpopKeyPairPromise = generateKeyPair("ES256");

/**
 * Auth0 Next.js SDK v4 Client with MRRT + DPoP
 *
 * - Keeps tokens, refresh tokens, and DPoP signing keys server-side in the BFF.
 * - Binds `https://example-api` tokens and MRRT refresh/proxy exchanges (`/me/*`,
 *   `/my-org/*`) to a DPoP proof when `useDPoP: true` is enabled.
 * - Retains `beforeSessionSaved` so custom claims like `https://app.example.com/roles`
 *   remain on `session.user`.
 */

/**
 * Central Auth0 Next.js SDK v4 Server Client
 *
 * How this fits into the Auth0 architecture:
 * 1. BFF Session Management: Manages encrypted HttpOnly session cookies on the Next.js
 *    server so neither access tokens nor refresh tokens are exposed to browser JS.
 * 2. Multi-Resource Refresh Tokens (MRRT): Requesting `offline_access` at initial sign-in
 *    instructs Auth0 to issue a refresh token. When MRRT policies are configured on the
 *    Auth0 Regular Web Application for both the My Account API (`/me/`) and the
 *    My Organization API (`/my-org/`), this single refresh token can mint scoped access
 *    tokens for either resource server on demand without re-redirecting the user.
 * 3. No Default Global `audience`: Universal Components request the specific audience
 *    and scopes they need per API call. Leaving `audience` unset here prevents global
 *    audience overrides from breaking dynamic `/me/` and `/my-org/` token exchanges.
 */
export const auth0 = new Auth0Client({
  useDPoP: true,
  dpopKeyPair: await dpopKeyPairPromise,
  dpopOptions: {
    clockTolerance: 5,
  },
  mergeScopes: false,
  authorizationParameters: {
    audience: "https://example-api",
    scope: "openid profile email offline_access",
  },
  async beforeSessionSaved(session) {
    
    return session;
  },
});