import { createHash } from "crypto";
import { auth0 } from "@/lib/auth0";
import TokenInspector, { type DPoPReference } from "./TokenInspector";

function deriveJktThumbprint(dpopKeyPair: unknown): string | null {
  try {
    const keyPair = dpopKeyPair as { publicKey?: unknown } | undefined;
    const publicKey = keyPair?.publicKey as
      | { export?: (opts: { format: "jwk" }) => Record<string, unknown> }
      | undefined;
    const jwk = publicKey?.export?.({ format: "jwk" });
    if (
      !jwk ||
      jwk.kty !== "EC" ||
      typeof jwk.crv !== "string" ||
      typeof jwk.x !== "string" ||
      typeof jwk.y !== "string"
    ) {
      return null;
    }

    // RFC 7638 / RFC 9449 canonical JWK thumbprint for EC keys
    const canonical = JSON.stringify({
      crv: jwk.crv,
      kty: jwk.kty,
      x: jwk.x,
      y: jwk.y,
    });
    return createHash("sha256").update(canonical).digest("base64url");
  } catch {
    return null;
  }
}

export default async function TokenInspectorServer() {
  const session = await auth0.getSession();

  if (!session?.tokenSet) {
    return null;
  }

  const idToken = session.tokenSet.idToken ?? null;
  const accessToken = session.tokenSet.accessToken ?? null;

  const clientConfig = auth0 as unknown as {
    config?: { useDPoP?: boolean; dpopKeyPair?: unknown };
  };
  const dpopEnabled = Boolean(clientConfig.config?.useDPoP);
  const dpopBinding: DPoPReference | null = dpopEnabled
    ? {
        enabled: true,
        alg: "ES256",
        jkt: deriveJktThumbprint(clientConfig.config?.dpopKeyPair),
        binding: "cnf.jkt (RFC 9449)",
      }
    : null;

  return (
    <TokenInspector
      idToken={idToken}
      accessToken={accessToken}
      dpop={dpopBinding}
    />
  );
}