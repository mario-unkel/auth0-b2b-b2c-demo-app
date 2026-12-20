import { auth0 } from "@/lib/auth0";
import B2cInviteForm from "@/components/B2cInviteForm";
import DelegatedAdminPanel from "@/components/DelegatedAdminPanel";
import MySecurityPanel from "@/components/MySecurityPanel";
import OrgSwitcher from "@/components/OrgSwitcher";
import TokenInspectorServer from "@/components/TokenInspectorServer";

const ROLES_CLAIM = "https://app.example.com/roles";
const ADMIN_ROLE_NAMES = new Set(["org admin", "admin"]);

/**
 * Checks whether the signed-in user holds the Organization Admin role
 * using the existing `https://app.example.com/roles` custom claim (e.g., ["Org Admin"]).
 */
function hasAdminRole(user: Record<string, unknown>): boolean {
  const rawRoles = user[ROLES_CLAIM] ?? user.roles;
  if (!Array.isArray(rawRoles)) return false;

  return rawRoles.some(
    (role) =>
      typeof role === "string" &&
      ADMIN_ROLE_NAMES.has(role.trim().toLowerCase())
  );
}

/**
 * Unified B2C & B2B Home Page (Next.js App Router Server Component)
 *
 * How this fits into the Auth0 architecture:
 * 1. Single Unified Entry Point (`/auth/login`):
 *    Requests `audience=https://example-api` + `offline_access` at login while letting
 *    Auth0 Universal Login resolve B2C individuals vs. B2B Organizations in one flow.
 * 2. Post-Login Context & Role Detection (`org_id` + `https://app.example.com/roles`):
 *    - `org_id` identifies an active B2B Organization session.
 *    - `https://app.example.com/roles` carries the user's assigned roles (such as "Org Admin")
 *      preserved on `session.user` by `beforeSessionSaved` in `src/lib/auth0.ts`.
 * 3. Multi-Organization Switching (`<OrgSwitcher />`):
 *    Queries `/me/v1/organizations` via MRRT. Automatically hides itself for B2C users or
 *    single-org B2B members, and renders an Organization Switcher dropdown in the header
 *    whenever a user belongs to 2+ Organizations.
 * 4. Role-Gated B2B Delegated Admin (`isOrgAdmin`):
 *    `<DelegatedAdminPanel />` renders strictly when `isB2B && isOrgAdmin`. Standard
 *    Organization members without the "Org Admin" role do not see the Organization
 *    Management section at all.
 * 5. Context-Specific Workflows:
 *    - B2C Sessions render `<B2cInviteForm />`, calling `/api/b2c/invite` (Management API
 *      user creation with `app_metadata.needsInvitation: true` + `/dbconnections/change_password`).
 *    - B2B Admin Sessions render `<DelegatedAdminPanel />`, embedding Auth0 Universal Components
 *      backed by the My Organization API (`/my-org/*`).
 * 6. Primary API Token + MRRT Universal Components:
 *    The session holds the `https://example-api` Access Token from initial login while
 *    `<OrgSwitcher />`, `<DelegatedAdminPanel />`, and `<MySecurityPanel />` mint `/me/`
 *    and `/my-org/` tokens transparently via Multi-Resource Refresh Tokens (MRRT), and
 *    `<TokenInspectorServer />` sits in the header next to Sign out with DPoP metadata.
 */
export default async function HomePage() {
  const session = await auth0.getSession();
  const auth0Domain =
    process.env.AUTH0_DOMAIN ?? process.env.NEXT_PUBLIC_AUTH0_DOMAIN ?? "";

  // Unauthenticated View: Single unified Universal Login entry point
  if (!session?.user) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-lg flex-col justify-center p-6">
        <div className="space-y-6 rounded-2xl border border-gray-200 bg-white p-8 shadow-xs">
          <header className="space-y-1.5">
            <span className="inline-block rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">
              Auth0 CIAM + B2B SaaS
            </span>
            <h1 className="text-2xl font-semibold text-gray-900">Welcome</h1>
            <p className="text-sm text-gray-500">
              Sign in with your account. Auth0 Universal Login resolves personal
              B2C accounts and B2B Organizations from a single flow.
            </p>
          </header>

          <a
            href="/auth/login"
            className="flex w-full items-center justify-center rounded-xl bg-gray-900 px-5 py-3 text-sm font-medium text-white hover:bg-gray-800 transition-colors"
          >
            Sign in
          </a>
        </div>
      </main>
    );
  }

  const { user } = session;
  const orgId = user.org_id as string | undefined;
  const orgName = user.org_name as string | undefined;
  const isB2B = Boolean(orgId);
  const isOrgAdmin = isB2B && hasAdminRole(user as Record<string, unknown>);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl flex-col justify-center px-6 py-10">
      <div className="w-full space-y-8 rounded-2xl border border-gray-200 bg-white p-8 sm:p-10 shadow-xs">
        {/* Signed-in Identity Summary + Org Switcher, Token Inspector & Sign Out */}
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-100 pb-6">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-block rounded-full px-3 py-1 text-xs font-medium ${
                  isB2B
                    ? "bg-indigo-50 text-indigo-700"
                    : "bg-emerald-50 text-emerald-700"
                }`}
              >
                {isB2B
                  ? `B2B Organization (${orgName || orgId})`
                  : "B2C Consumer Account"}
              </span>
              {isB2B && (
                <span className="inline-block rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700">
                  Role: {isOrgAdmin ? "Org Admin" : "Member"}
                </span>
              )}
            </div>
            <h1 className="text-2xl font-semibold text-gray-900">
              {user.name || user.email}
            </h1>
            <p className="text-sm text-gray-500">{user.email}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <OrgSwitcher
              domain={auth0Domain}
              currentOrgId={orgId}
              currentOrgName={orgName}
            />
            <TokenInspectorServer />
            <a
              href="/auth/logout"
              className="rounded-xl border border-gray-200 px-4 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-colors"
            >
              Sign out
            </a>
          </div>
        </header>

        {/* Stacked Full-Width Sections */}
        <div className="space-y-8">
          {/* B2B Admin-Only Section: Completely hidden if the user lacks "Org Admin" */}
          {isB2B && isOrgAdmin && (
            <section className="space-y-4 border-b border-gray-100 pb-8">
              <div className="space-y-1">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  B2B Organization Management
                </h2>
                <p className="text-sm text-gray-600">
                  Delegated administration powered by Universal Components and
                  the Auth0 My Organization API.
                </p>
              </div>
              <DelegatedAdminPanel />
            </section>
          )}

          {/* B2C Section: Invite-Only Onboarding */}
          {!isB2B && (
            <section className="space-y-4 border-b border-gray-100 pb-8">
              <div className="space-y-1">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  B2C Invite-Only Onboarding
                </h2>
                <p className="text-sm text-gray-600">
                  Provision an invite-only database account and trigger a
                  Liquid-branched activation email.
                </p>
              </div>
              <B2cInviteForm />
            </section>
          )}

          {/* Shared Self-Service Security (B2C + all B2B users, Org Admin or Member) via My Account API */}
          <section className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                Account Security
              </h2>
              <p className="text-sm text-gray-600">
                Enroll or revoke MFA factors and passkeys via Universal
                Components and Multi-Resource Refresh Tokens (MRRT).
              </p>
            </div>
            <div className="w-full sm:w-auto sm:min-w-64">
              <MySecurityPanel domain={auth0Domain} />
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}