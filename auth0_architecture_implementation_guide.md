# Exploring B2C Invite Workflows and Self-Service Administration with Auth0

This app gives you a hands-on look at how Auth0 handles both invite-only consumer (B2C) onboarding and delegated business (B2B) administration within a single, unified identity architecture.

Because you have access to both this codebase and the backing Auth0 tenant, you can trace every flow from the frontend React components right down to the tenant configurations, Actions, and APIs. Rather than locking you into a single pattern, Auth0 gives you a spectrum of ways to build these experiences depending on how much UI you want to own versus how fast you want to ship. This guide walks through the building blocks we used, the APIs doing the heavy lifting behind the scenes, and the alternative implementation paths available to your team.

## 1. The Invite-Only B2C Onboarding Flow

Unlike B2B flows that have a native Organization Invitation object, B2C database connections rely on disabling public sign-ups on the connection itself (you can do this directly on the DB connection) and repurposing the password reset workflow into an account activation experience. You can read more about this foundational pattern in the [Auth0 User Invitations documentation](https://auth0.com/docs/customize/email/user-invitations).

### Path A: What We Built in the Next.js App (API-Driven Integration)

In our Next.js application, we took the full-control route so you can see the exact API mechanics in code. Inside `src/app/api/b2c/invite/route.ts`, the backend authenticates against the [Auth0 Management API](https://auth0.com/docs/api/management/v2) using a Machine-to-Machine (M2M) token and provisions the user on the `Username-Password-Authentication` database connection.

When creating the account via `POST /api/v2/users`, we generate a high-entropy placeholder password that satisfies the connection's password policy, keep `email_verified` set to `false`, and attach an `app_metadata` flag called `needsInvitation`:

```
{
  "email": "prospect@example.com",
  "connection": "Username-Password-Authentication",
  "email_verified": false,
  "password": "<generated-strong-password>",
  "app_metadata": {
    "needsInvitation": true
  }
}

```

Immediately after creating the user record, our backend calls the Authentication API's [Change Password endpoint](https://auth0.com/docs/api/authentication/change-password/change-password) (`POST /dbconnections/change_password`). This tells Auth0 to dispatch an email using our customized **Change Password (Link)** template.

If you inspect the email templates in the Auth0 Dashboard, you will see [Liquid syntax](https://auth0.com/docs/customize/email/email-templates/use-liquid-syntax-in-email-templates) branching directly on `user.app_metadata.needsInvitation`. When that flag is `true`, the recipient sees a clean "You've been invited to join!" activation email instead of a standard password reset prompt. Once the user sets their password and signs in for the first time, a lightweight [Post-Login Action](https://auth0.com/docs/customize/actions/explore-triggers/signup-and-login-triggers/login-trigger) flips `needsInvitation` to `false` (scoped strictly to non-organization logins so it never interferes with B2B flows). From that moment on, any future password resets render the standard reset copy.

### Path B: What We Configured in the Tenant (Hosted Universal Portals + Auth0 Forms)

Building an invite API in your own backend works great when invitations are triggered programmatically by your core product. However, if you want to give internal operators or e d users a self-service UI to invite B2C users without building, hosting, or securing that frontend and backend yourself, you can use [Auth0 Universal Portals](https://auth0.com/docs/customize/portals) paired with [Auth0 Forms](https://auth0.com/docs/customize/forms).

We configured this exact alternative directly in the demo tenant (`Portal - Invite B2C User`) so you can compare both side by side. Universal Portals are Auth0-hosted self-service pages where the portal server manages single sign-on, refresh tokens, and session cookies on your behalf, keeping tokens completely out of the browser.

Inside our hosted Portal page, we embedded an Auth0 Form (`page:component:auth0:form`) that collects the invitee's email address, first name, last name, and country. When submitted, the Form triggers an Auth0 Flow on the backend. Using a secure Vault connection to the Management API, the Flow creates the user with `user_metadata` (storing their name and country for downstream routing) alongside `app_metadata.needsInvitation: true`, and then fires an HTTP request to `/dbconnections/change_password`. You get the exact same Liquid-branched invitation email and activation experience, plus richer profile capture, with zero application code to maintain.

## 2. Unified Login and B2B Self-Service Administration

Beyond B2C invitations, this repository demonstrates how the exact same Next.js application (`@auth0/nextjs-auth0` v4) serves B2B customers using [Auth0 Organizations](https://auth0.com/docs/manage-users/organizations).

### Embedded Universal Components vs. Hosted Portals vs. Pure APIs

When enterprise customers ask for self-service tools to manage their organization details, verify domains, configure SSO, or enroll MFA and passkeys, Auth0 gives you three ways to deliver those capabilities:

1. **Embedded Universal Components (Used in Our App):** In this Next.js repo, we embedded [Auth0 Universal Components](https://auth0.com/docs/get-started/universal-components/universal-components-overview) (`@auth0/universal-components-react`) directly into our React UI via the `DelegatedAdminPanel`. When an Organization Administrator signs in, the app performs an on-demand token exchange scoped to the [My Organization API](https://auth0.com/docs/manage-users/my-organization-api) (`/my-org/`). This keeps the entire admin experience inside your application's layout with no external redirects, while Auth0's pre-built React components handle the complex UI state and API calls.

2. **Hosted Universal Portals (Available in the Tenant):** Just like our B2C Form example, you can offload B2B administration and personal security settings (MFA and passkeys via the [My Account API](https://auth0.com/docs/manage-users/my-account-api)) to an Auth0-hosted Universal Portal. The Portal server uses [Multi-Resource Refresh Tokens (MRRT)](https://auth0.com/docs/secure/tokens/refresh-tokens/multi-resource-refresh-token) to mint scoped tokens on the fly and even handles [MFA step-up authentication](https://auth0.com/docs/secure/multi-factor-authentication/step-up-authentication) out of the box when a user performs a sensitive operation.

3. **Pure Headless APIs:** If your design system requires bespoke markup down to every pixel, your application can call the My Account API, My Organization API, and Management API directly without using Universal Components or Portals.

## 3. Scaling Subscriptions and Entitlements with Fine-Grained Authorization

As your subscription tiers, trial windows, and organizational hierarchies grow more nuanced, encoding every entitlement inside JWT claims or flat role-based access control (RBAC) tables can quickly become rigid. For modeling dynamic subscription entitlements and resource-level permissions across both B2C tiers and B2B accounts, we recommend pairing Auth0 authentication with Fine-Grained Authorization powered by [OpenFGA](https://openfga.dev/) or [Auth0 FGA](https://docs.fga.dev/). OpenFGA is an open-source, CNCF-hosted authorization engine inspired by Google Zanzibar that you can self-host and operate within your own infrastructure, whereas Auth0 FGA is the fully managed, high-availability SaaS offering built on top of that exact same engine. Choosing Auth0 FGA removes the operational overhead of scaling and maintaining low-latency authorization clusters yourself while giving you enterprise tooling and turnkey integrations like [Relationship Sync](https://docs.fga.dev/relationship-sync/overview), which automatically keeps your identity, group, and organizational relationships synchronized with your authorization store without writing custom event-driven sync pipelines.

## 4. Navigating the Repo and Tenant

When exploring the project, start by signing in through the Next.js app and expanding the built-in `TokenInspector` widget on the main screen. It lets you inspect the live ID and Access token claims as you switch between a B2C invited user and a B2B Organization administrator.

In the **GitHub repository**, check out `src/lib/auth0.ts` for the unified SDK configuration, `src/app/api/b2c/invite/route.ts` for the M2M user provisioning and password-change trigger, and `src/components/B2cInviteForm.tsx` alongside the `DelegatedAdminPanel` for the in-app UI.

In the **Auth0 Dashboard**, head over to **Branding > Email Templates** (select *Change Password (Link)*) to inspect the Liquid template branching on `needsInvitation`. Then visit **Actions > Forms** to open `Portal - Invite B2C User` and its attached Flow (`Portal - Create Invited B2C User & Send Email`) to see how the zero-code Universal Portal alternative accomplishes user creation, profile attribute capture, and email dispatch in a visual workflow.

## Why This Matters for Your Architecture

Identity requirements rarely stay static. You might launch with a straightforward API-driven invite route in your application today, introduce self-service profile and MFA management next quarter, and onboard enterprise tenants requiring domain verification and delegated admin controls shortly after.

By standardizing on Auth0, you do not have to rebuild your authentication core each time those requirements evolve. You can mix and match low-level Management and Authentication APIs, drop-in React Universal Components, customizable Actions, and fully hosted Universal Portals on top of a single user store and session layer.