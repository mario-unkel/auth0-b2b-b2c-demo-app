"use client";

import { useState } from "react";
import {
  OrganizationDetailsEdit,
  OrganizationMemberManagement,
  DomainTable,
  SsoProviderTable,
  SsoProviderCreate,
  SsoProviderEdit,
} from "@auth0/universal-components-react";

type AdminTab = "members" | "sso" | "domains" | "details";

interface DelegatedAdminPanelProps {
  orgId: string;
  orgName?: string | null;
}

export default function DelegatedAdminPanel({
  orgId,
  orgName,
}: DelegatedAdminPanelProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>("members");
  const [ssoView, setSsoView] = useState<
    { mode: "list" } | { mode: "create" } | { mode: "edit"; providerId: string }
  >({ mode: "list" });

  const tabs: { id: AdminTab; label: string }[] = [
    { id: "members", label: "Members & Invites" },
    { id: "sso", label: "SSO Providers" },
    { id: "domains", label: "Verified Domains" },
    { id: "details", label: "Org Details" },
  ];

  return (
    <section className="w-full max-w-5xl bg-white rounded-[24px] shadow-[0_4px_32px_rgba(0,0,0,0.06)] border border-gray-200/80 overflow-hidden">
      <div className="px-6 py-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-gray-900">
              Delegated Organization Admin
            </h2>
            <span className="inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
              {orgName ?? orgId}
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-0.5">
            Manage members, invitations, verified domains, and Federated SSO connections.
          </p>
        </div>

        <div className="flex items-center gap-1 bg-gray-100/80 p-1 rounded-xl self-start">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                if (tab.id === "sso") setSsoView({ mode: "list" });
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? "bg-white text-gray-900 shadow-2xs"
                  : "text-gray-500 hover:text-gray-800"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6">
        {activeTab === "members" && <OrganizationMemberManagement />}

        {activeTab === "domains" && (
          <DomainTable
            onCreateProvider={() => {
              setActiveTab("sso");
              setSsoView({ mode: "create" });
            }}
            onOpenProvider={(provider: { id?: string }) => {
              if (provider?.id) {
                setActiveTab("sso");
                setSsoView({ mode: "edit", providerId: provider.id });
              }
            }}
          />
        )}

        {activeTab === "sso" && (
          <>
            {ssoView.mode === "list" && (
              <SsoProviderTable
                createAction={{
                  onAfter: () => setSsoView({ mode: "create" }),
                }}
                editAction={{
                  onAfter: (provider: { id?: string }) => {
                    if (provider?.id) {
                      setSsoView({ mode: "edit", providerId: provider.id });
                    }
                  },
                }}
              />
            )}

            {ssoView.mode === "create" && (
              <SsoProviderCreate
                createAction={{
                  onAfter: () => setSsoView({ mode: "list" }),
                }}
                backButton={{
                  onClick: () => setSsoView({ mode: "list" }),
                }}
              />
            )}

            {ssoView.mode === "edit" && (
              <SsoProviderEdit
                providerId={ssoView.providerId}
                backButton={{
                  onClick: () => setSsoView({ mode: "list" }),
                }}
              />
            )}
          </>
        )}

        {activeTab === "details" && <OrganizationDetailsEdit />}
      </div>
    </section>
  );
}