import Link from "next/link";
import {
  auth0,
  getOrgAdminContext,
  buildOrgAdminUpgradeUrl,
} from "@/lib/auth0";
import LoginButton from "@/components/LoginButton";
import LogoutButton from "@/components/LogoutButton";
import Profile from "@/components/Profile";
import DelegatedAdminPanel from "@/components/DelegatedAdminPanel";
import B2cInviteForm from "@/components/B2cInviteForm";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ admin?: string }>;
}) {
  const params = await searchParams;
  const session = await auth0.getSession();
  const user = session?.user;

  const {
    isOrgUser,
    isOrgAdmin,
    hasMyOrgToken,
    orgId,
    orgName,
    roles,
  } = getOrgAdminContext(user);

  const isAdminPanelOpen =
    params.admin === "open" && isOrgAdmin && hasMyOrgToken;
  const upgradeHref = orgId
    ? buildOrgAdminUpgradeUrl(orgId, user?.email as string | undefined)
    : "#";

  return (
    <main className="min-h-screen bg-[#efefef] flex flex-col items-center justify-center gap-6 px-6 py-12">
      <div className="bg-white rounded-[28px] shadow-[0_4px_32px_rgba(0,0,0,0.08)] px-10 py-10 flex flex-col items-center gap-4 w-full max-w-[390px]">
        {user ? (
          <>
            <div className="flex flex-col items-center gap-1.5 text-center">
              <h1 className="text-[17px] font-bold text-gray-900 tracking-tight">
                Your account
              </h1>
              <div className="flex flex-wrap items-center justify-center gap-1.5 mt-0.5">
                <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-medium text-gray-700">
                  {isOrgUser ? `B2B · ${orgName ?? orgId}` : "B2C · Personal"}
                </span>

                {isOrgAdmin && (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                    {roles[0] ?? "Organization Admin"}
                  </span>
                )}
              </div>
            </div>

            <div className="w-full h-px bg-gray-100" />
            <Profile />

            {isOrgAdmin && orgId && (
              <div className="w-full pt-1 flex flex-col items-center gap-1.5">
                {!hasMyOrgToken ? (
                  <a
                    href={upgradeHref}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gray-900 px-4 py-2.5 text-xs font-medium text-white hover:bg-gray-800 transition-colors"
                  >
                    <span>B2B Administration</span>
                    <span className="rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-normal text-gray-200">
                      Acquire Token
                    </span>
                  </a>
                ) : (
                  <Link
                    href={isAdminPanelOpen ? "/" : "/?admin=open"}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gray-900 px-4 py-2.5 text-xs font-medium text-white hover:bg-gray-800 transition-colors"
                  >
                    <span>
                      {isAdminPanelOpen
                        ? "Close B2B Administration"
                        : "B2B Administration"}
                    </span>
                  </Link>
                )}
              </div>
            )}
            {!isOrgUser && <B2cInviteForm />}
            <LogoutButton />
          </>
        ) : (
          <>
            <h1 className="text-[17px] font-bold text-gray-900 tracking-tight">
              Welcome
            </h1>
            <p className="text-[13px] text-gray-400 text-center leading-relaxed -mt-2">
              Get started by logging in to your account
            </p>
            <div className="h-2" />
            <LoginButton />
          </>
        )}
      </div>

      {user && isAdminPanelOpen && orgId && (
        <DelegatedAdminPanel orgId={orgId} orgName={orgName} />
      )}
    </main>
  );
}