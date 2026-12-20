import { auth0 } from "@/lib/auth0";
import TokenInspector from "./TokenInspector";

export default async function TokenInspectorServer() {
  const session = await auth0.getSession();

  if (!session?.tokenSet) {
    return null;
  }

  const idToken = session.tokenSet.idToken ?? null;
  const accessToken = session.tokenSet.accessToken ?? null;

  return <TokenInspector idToken={idToken} accessToken={accessToken} />;
}