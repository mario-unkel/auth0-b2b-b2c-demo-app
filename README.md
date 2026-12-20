# Auth0 Unified B2C & B2B Next.js Demo

This Next.js 16 (App Router) application demonstrates how to serve both invite-only consumer (B2C) users and enterprise (B2B) Organizations within a single application using `@auth0/nextjs-auth0` v4.

For a deeper architectural walkthrough of the Auth0 building blocks, APIs, and hosted Universal Portal alternatives configured in our demo tenant, check out [`README_PROSPECT.md`](./README_PROSPECT.md).

## What This App Demonstrates

1. **Unified B2C & B2B Authentication:** Single login entry point supporting personal accounts alongside Auth0 Organizations, complete with a collapsible `TokenInspector` widget to inspect live ID and Access token claims.
2. **Invite-Only B2C Onboarding:** Server-side user provisioning via the Auth0 Management API (`POST /api/v2/users` with `app_metadata.needsInvitation: true`) paired with Liquid-branched password-change invitation emails (`/dbconnections/change_password`).
3. **Embedded B2B Delegated Administration:** On-demand token exchange for the My Organization API (`/my-org/`) powering embedded React widgets from `@auth0/universal-components-react` (`DelegatedAdminPanel`).

## Prerequisites & HTTPS Requirement

Auth0 requires **HTTPS** for Application Login URIs (used when initiating organization/invitation redirects from email links), secure cookie attributes, and My Organization / Universal Components CORS and Web Origins validation. Plain `http://localhost:3000` will be rejected by Auth0 when configuring `Initiate Login URI` for invitation and password-reset flows.

To run this app locally, either deploy it to an HTTPS preview URL (such as Vercel) or proxy your local Next.js dev server over HTTPS using **Caddy** (`https://auth0-demo.localhost`).

## Local Setup

### 1. Install Dependencies & Configure Environment

```bash
npm install
```

Create a `.env.local` file in the project root:

```env
APP_BASE_URL=https://auth0-demo.localhost
AUTH0_SECRET=<run: openssl rand -hex 32>
AUTH0_DOMAIN=<your-tenant-domain>
AUTH0_CLIENT_ID=<your-web-app-client-id>
AUTH0_CLIENT_SECRET=<your-web-app-client-secret>

# Management API M2M credentials (requires create:users scope)
AUTH0_MGMT_CLIENT_ID=<your-m2m-client-id>
AUTH0_MGMT_CLIENT_SECRET=<your-m2m-client-secret>
AUTH0_MGMT_AUDIENCE=https://<your-tenant-domain>/api/v2/
AUTH0_DB_CONNECTION=Username-Password-Authentication
```

In your Auth0 Application settings, configure:
* **Application Login URI:** `https://auth0-demo.localhost/login`
* **Allowed Callback URLs:** `https://auth0-demo.localhost/auth/callback`
* **Allowed Logout URLs:** `https://auth0-demo.localhost`
* **Allowed Web Origins:** `https://auth0-demo.localhost`

### 2. Option A: Local HTTPS with Caddy (Recommended)

[Caddy](https://caddyserver.com/) automatically provisions and trusts a local TLS certificate for `.localhost` domains with zero manual certificate management.

1. **Install Caddy** (e.g., on macOS via Homebrew):
   ```bash
   brew install caddy
   ```
2. **Create a `Caddyfile`** in the project root (if not already present):
   ```caddyfile
   auth0-demo.localhost {
     tls internal
     reverse_proxy localhost:3000
   }
   ```
3. **Start Next.js and Caddy** in two terminal tabs:
   ```bash
   # Terminal 1: Start Next.js on port 3000
   npm run dev
   ```
   ```bash
   # Terminal 2: Start Caddy HTTPS reverse proxy (prompts once to trust local root CA)
   caddy run
   ```
4. Open **`https://auth0-demo.localhost`** in your browser.

*(Note: If Node.js server-side requests need to trust Caddy's local root CA on your machine, you can export `NODE_EXTRA_CA_CERTS="$(caddy environ | grep CADDY_DATA_DIR | cut -d= -f2)/caddy/pki/authorities/local/root.crt"` or point directly to Caddy's `root.crt` in your local data directory.)*

### 3. Option B: Hosted HTTPS Deployment

If you prefer not to run a local reverse proxy, deploy the repository to an HTTPS host (e.g., Vercel, Render, or Fly.io) or expose port `3000` through an HTTPS tunnel (`ngrok http 3000` or Cloudflare Tunnel), then update `APP_BASE_URL` and your Auth0 Application URLs to match that HTTPS origin.