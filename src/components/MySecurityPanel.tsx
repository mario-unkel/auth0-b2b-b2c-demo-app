"use client";

import { useEffect, useState } from "react";
import {
  UserMFAManagement,
  UserPasskeyManagement,
} from "@auth0/universal-components-react";
import { Auth0ComponentProvider } from "@auth0/universal-components-react/rwa";

type MySecurityPanelProps = {
  /**
   * Your Auth0 tenant domain (e.g., "wolters.oktademo.cloud" or a custom domain).
   * Passed down from the Server Component so it works even if only `AUTH0_DOMAIN`
   * is defined in `.env.local`.
   */
  domain?: string;
};

/**
 * Self-Service Account Security Modal (MFA Factors + Passkeys)
 *
 * How this fits into the Auth0 architecture:
 * 1. Shared Across B2C & B2B: Unlike the My Organization API (which requires an
 *    `org_id` claim in the session), the Auth0 My Account API (`/me/v1/authentication-methods`)
 *    operates on the signed-in user's personal identity (`sub`). Because MRRT is active,
 *    both standalone B2C users and B2B Organization members can open this modal immediately
 *    without losing their current session or Organization context.
 * 2. `Auth0ComponentProvider` (`/rwa` subpath + `mode="proxy"`):
 *    Tells Universal Components that this is a Regular Web Application backed by a server
 *    session. Setting `proxyConfig={{ baseUrl: "/" }}` routes API calls to `/me/*` on the
 *    same Next.js origin, where `src/proxy.ts` handles token minting and forwarding.
 * 3. `UserMFAManagement` & `UserPasskeyManagement`:
 *    - `UserMFAManagement` lets the user enroll and delete TOTP apps, Email/SMS OTP,
 *      Push notifications, and recovery codes, automatically handling step-up MFA prompts.
 *    - `UserPasskeyManagement` runs WebAuthn passkey registration and revocation ceremonies
 *      (requires HTTPS via Caddy/production, Passkeys enabled on the DB connection, and an
 *      Auth0 custom domain matching the Relying Party ID).
 */
export default function MySecurityPanel({ domain }: MySecurityPanelProps) {
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"mfa" | "passkeys">("mfa");

  const resolvedDomain = (
    domain ||
    process.env.NEXT_PUBLIC_AUTH0_DOMAIN ||
    ""
  )
    .replace(/^https?:\/\//, "")
    .replace(/\/$/, "");

  // Allow closing the modal cleanly with the Escape key
  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-medium text-gray-900 shadow-2xs hover:bg-gray-50 transition-colors cursor-pointer"
      >
        My Security (MFA & Passkeys)
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="My Security"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
        >
          <div className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
              <div>
                <h2 className="text-base font-semibold text-gray-900">
                  My Security
                </h2>
                <p className="text-xs text-gray-500">
                  Manage multi-factor authentication methods and passkeys via the
                  Auth0 My Account API.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-gray-500 hover:bg-gray-100 hover:text-gray-900 cursor-pointer"
              >
                Close
              </button>
            </div>

            {/* Sub-navigation Tabs */}
            <div className="flex gap-2 border-b border-gray-100 bg-gray-50/70 px-6 py-2.5">
              <button
                type="button"
                onClick={() => setActiveTab("mfa")}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  activeTab === "mfa"
                    ? "bg-gray-900 text-white"
                    : "text-gray-600 hover:bg-gray-200/60 hover:text-gray-900"
                }`}
              >
                MFA Factors
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("passkeys")}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  activeTab === "passkeys"
                    ? "bg-gray-900 text-white"
                    : "text-gray-600 hover:bg-gray-200/60 hover:text-gray-900"
                }`}
              >
                Passkeys
              </button>
            </div>

            {/* Universal Components Body (proxied through Next.js /me/* via MRRT) */}
            <div className="flex-1 overflow-y-auto p-6">
              <Auth0ComponentProvider
                domain={resolvedDomain}
                mode="proxy"
                proxyConfig={{ baseUrl: "/" }}
              >
                {activeTab === "mfa" ? (
                  <UserMFAManagement />
                ) : (
                  <UserPasskeyManagement />
                )}
              </Auth0ComponentProvider>
            </div>
          </div>
        </div>
      )}
    </>
  );
}