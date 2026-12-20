"use client";

import { OrganizationSwitcher } from "@auth0/universal-components-react";
import { Auth0ComponentProvider } from "@auth0/universal-components-react/rwa";

type OrgSwitcherProps = {
  /**
   * Your Auth0 tenant domain (e.g., "wolters.oktademo.cloud" or a custom domain).
   */
  domain?: string;
  /**
   * Active `org_id` claim from the user's server session (`session.user.org_id`).
   */
  currentOrgId?: string;
  /**
   * Optional `org_name` claim from the user's server session, if included in ID tokens.
   */
  currentOrgName?: string;
};

/**
 * B2B Multi-Organization Switcher (Header Dropdown)
 *
 * How this fits into the Auth0 architecture:
 * 1. Cross-Organization Discovery via My Account API:
 *    Unlike the My Organization API (`/my-org/*`), which is scoped strictly to a single
 *    active `org_id`, `OrganizationSwitcher` queries the My Account API endpoint
 *    `GET /me/v1/organizations` using the `read:me:organizations` scope to list every
 *    Organization the signed-in user belongs to.
 * 2. Transparent MRRT Token Exchange:
 *    `Auth0ComponentProvider` in `mode="proxy"` sends the request to `/me/v1/organizations`
 *    on the Next.js server, where `src/proxy.ts` exchanges the session's Multi-Resource
 *    Refresh Token for a `/me/` access token automatically.
 * 3. Smart Visibility:
 *    Renders nothing while loading and stays hidden when the user belongs to 0 or 1
 *    Organization—meaning B2C consumers and single-org B2B members never see an empty
 *    dropdown, while multi-org users can switch workspaces in one click.
 * 4. Context Switch via `/auth/login?organization=...`:
 *    Selecting a different Organization triggers a silent Auth0 authorization request
 *    with `organization=<target_org_id>`, minting a fresh Next.js session and refresh
 *    token scoped to the newly selected Organization.
 */
export default function OrgSwitcher({
  domain,
  currentOrgId,
  currentOrgName,
}: OrgSwitcherProps) {
  const resolvedDomain = (
    domain ||
    process.env.NEXT_PUBLIC_AUTH0_DOMAIN ||
    ""
  )
    .replace(/^https?:\/\//, "")
    .replace(/\/$/, "");

  return (
    <Auth0ComponentProvider
      domain={resolvedDomain}
      mode="proxy"
      proxyConfig={{ baseUrl: "/" }}
    >
      <OrganizationSwitcher
        currentOrganizationId={currentOrgId}
        currentOrganizationName={currentOrgName}
        onSwitchOrganization={(organization) => {
          const params = new URLSearchParams({
            organization: organization.id,
            returnTo: "/",
          });
          window.location.assign(`/auth/login?${params.toString()}`);
        }}
      />
    </Auth0ComponentProvider>
  );
}