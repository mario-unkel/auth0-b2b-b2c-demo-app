import { Auth0Client } from "@auth0/nextjs-auth0/server";

export const CLAIMS_NAMESPACE = "https://app.example.com";
export const ROLES_CLAIM = `${CLAIMS_NAMESPACE}/roles`;
export const MY_ORG_PERMISSIONS_CLAIM = "urn:auth0:my_org_current_user_permissions";

const ADMIN_ROLE_NAMES = [
  "Organization Super Admin",
  "Organization Admin",
  "admin",
];

const domain = process.env.AUTH0_DOMAIN!;
export const MY_ORG_AUDIENCE = `https://${domain}/my-org/`;

export const MY_ORG_SCOPES = [
  "openid",
  "profile",
  "email",
  "offline_access",
  "read:my_org:configuration",
  "read:my_org:details",
  "update:my_org:details",
  "read:my_org:domains",
  "create:my_org:domains",
  "update:my_org:domains",
  "delete:my_org:domains",
  "read:my_org:identity_providers",
  "create:my_org:identity_providers",
  "update:my_org:identity_providers",
  "delete:my_org:identity_providers",
  "update:my_org:identity_providers_detach",
  "create:my_org:identity_providers_tests",
  "read:my_org:identity_providers_tests",
  "create:my_org:identity_providers_domains",
  "delete:my_org:identity_providers_domains",
  "read:my_org:identity_providers_provisioning",
  "create:my_org:identity_providers_provisioning",
  "update:my_org:identity_providers_provisioning",
  "delete:my_org:identity_providers_provisioning",
  "read:my_org:identity_providers_scim_tokens",
  "create:my_org:identity_providers_scim_tokens",
  "delete:my_org:identity_providers_scim_tokens",
  "read:my_org:members",
  "delete:my_org:memberships",
  "read:my_org:member_roles",
  "create:my_org:member_roles",
  "delete:my_org:member_roles",
  "read:my_org:member_invitations",
  "create:my_org:member_invitations",
  "delete:my_org:member_invitations",
  "read:my_org:user_stores",
].join(" ");

export const auth0 = new Auth0Client({
  // Single clean OIDC login configuration that works for both B2C and B2B users
  authorizationParameters: {
    scope: "openid profile email offline_access",
  },
  async beforeSessionSaved(session, idToken) {
    const extraClaims: Record<string, unknown> = {};

    if (idToken) {
      try {
        const payloadBase64 = idToken
          .split(".")[1]
          .replace(/-/g, "+")
          .replace(/_/g, "/");
        const decoded = JSON.parse(
          Buffer.from(payloadBase64, "base64").toString("utf8")
        );

        if (decoded[MY_ORG_PERMISSIONS_CLAIM]) {
          extraClaims[MY_ORG_PERMISSIONS_CLAIM] = decoded[MY_ORG_PERMISSIONS_CLAIM];
        }
        if (decoded[ROLES_CLAIM]) {
          extraClaims[ROLES_CLAIM] = decoded[ROLES_CLAIM];
        }
        if (decoded.org_name) {
          extraClaims.org_name = decoded.org_name;
        }
      } catch {
        // Ignore malformed token fallback
      }
    }

    return {
      ...session,
      user: {
        ...session.user,
        ...extraClaims,
      },
    };
  },
});

export function getOrgAdminContext(user?: Record<string, unknown> | null) {
  if (!user) {
    return {
      isOrgUser: false,
      isOrgAdmin: false,
      hasMyOrgToken: false,
      orgId: null,
      orgName: null,
      roles: [] as string[],
      myOrgPermissions: [] as string[],
    };
  }

  const orgId = (user.org_id as string | undefined) ?? null;
  const orgName = (user.org_name as string | undefined) ?? null;

  const rawRoles = user[ROLES_CLAIM];
  const roles = Array.isArray(rawRoles) ? (rawRoles as string[]) : [];

  const rawPermissions = user[MY_ORG_PERMISSIONS_CLAIM];
  const myOrgPermissions = Array.isArray(rawPermissions)
    ? (rawPermissions as string[])
    : [];

  const isOrgUser = Boolean(orgId);
  const hasMyOrgToken = myOrgPermissions.some((perm) => perm.includes(":my_org:"));
  const hasAdminRoleClaim = roles.some((role) =>
    ADMIN_ROLE_NAMES.some(
      (adminRole) => adminRole.toLowerCase() === role.toLowerCase()
    )
  );

  const isOrgAdmin = isOrgUser && (hasAdminRoleClaim || hasMyOrgToken);

  return {
    isOrgUser,
    isOrgAdmin,
    hasMyOrgToken,
    orgId,
    orgName,
    roles,
    myOrgPermissions,
  };
}

/**
 * Builds the post-login token upgrade URL that acquires the /my-org/ access token
 * (and triggers step-up MFA only if required by My Organization API policy),
 * then returns directly to the app with the B2B Admin panel open.
 */
export function buildOrgAdminUpgradeUrl(orgId: string, email?: string | null) {
  const params = new URLSearchParams({
    organization: orgId,
    audience: MY_ORG_AUDIENCE,
    scope: MY_ORG_SCOPES,
    returnTo: "/?admin=open",
  });

  if (email) {
    params.set("login_hint", email);
  }

  return `/auth/login?${params.toString()}`;
}