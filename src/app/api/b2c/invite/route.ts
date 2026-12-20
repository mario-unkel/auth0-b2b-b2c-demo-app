import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { auth0 } from "@/lib/auth0";
import { getManagementToken } from "@/lib/auth0-mgmt";

function generateStrongPassword(): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const specials = "!@#$%^&*()-_=+";
  const all = upper + lower + digits + specials;

  const pick = (pool: string) => pool[crypto.randomInt(pool.length)];

  const chars = [
    pick(upper),
    pick(lower),
    pick(digits),
    pick(specials),
    ...Array.from({ length: 20 }, () => pick(all)),
  ];

  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  return chars.join("");
}

export async function POST(request: NextRequest) {
  const session = await auth0.getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as { email?: string } | null;
  const email = body?.email?.trim().toLowerCase();

  if (!email || !email.includes("@")) {
    return NextResponse.json({ error: "Valid email is required." }, { status: 400 });
  }

  const domain = process.env.AUTH0_DOMAIN;
  const clientId = process.env.AUTH0_CLIENT_ID;
  const connection = process.env.AUTH0_DB_CONNECTION ?? "Username-Password-Authentication";

  if (!domain || !clientId) {
    return NextResponse.json(
      { error: "Missing Auth0 application configuration." },
      { status: 500 }
    );
  }

  try {
    const mgmtToken = await getManagementToken();

    // 1. Create B2C database user with needsInvitation flag and strong initial password
    const createUserRes = await fetch(`https://${domain}/api/v2/users`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${mgmtToken}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        email,
        connection,
        email_verified: false,
        password: generateStrongPassword(),
        app_metadata: {
          needsInvitation: true,
        },
      }),
    });

    if (!createUserRes.ok) {
      const details = await createUserRes.text();
      return NextResponse.json(
        {
          error: "Failed to create invited user.",
          step: "create_user",
          details,
        },
        { status: createUserRes.status }
      );
    }

    const createdUser = (await createUserRes.json()) as { user_id: string };

    // 2. Trigger password-change email (branched via Liquid on app_metadata.needsInvitation)
    const inviteEmailRes = await fetch(`https://${domain}/dbconnections/change_password`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        client_id: clientId,
        email,
        connection,
      }),
    });

    if (!inviteEmailRes.ok) {
      const details = await inviteEmailRes.text();
      return NextResponse.json(
        {
          error: "User created, but failed to send invitation email.",
          step: "change_password",
          userId: createdUser.user_id,
          details,
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      userId: createdUser.user_id,
      email,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected error";
    return NextResponse.json({ error: message, step: "unexpected" }, { status: 500 });
  }
}