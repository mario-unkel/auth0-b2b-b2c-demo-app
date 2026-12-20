"use client";

import { useState } from "react";

interface TokenInspectorProps {
  idToken: string | null;
  accessToken: string | null;
}

function decodeToken(token: string | null): {
  type: "JWT" | "JWE / Opaque" | "Missing";
  formatted: string;
} {
  if (!token) {
    return { type: "Missing", formatted: "// No token available in current session" };
  }

  const parts = token.split(".");

  try {
    const decodeBase64Url = (str: string) => {
      const base64 = str.replace(/-/g, "+").replace(/_/g, "/");
      const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
      const binary = atob(base64);
      const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
      return JSON.parse(new TextDecoder().decode(bytes));
    };

    // Standard 3-part signed JWT (header.payload.signature)
    if (parts.length === 3) {
      const header = decodeBase64Url(parts[0]);
      const payload = decodeBase64Url(parts[1]);
      return {
        type: "JWT",
        formatted: JSON.stringify({ header, payload }, null, 2),
      };
    }

    // 5-part encrypted JWE (common for Auth0 Access Tokens without AUTH0_AUDIENCE)
    if (parts.length === 5) {
      const header = decodeBase64Url(parts[0]);
      return {
        type: "JWE / Opaque",
        formatted: JSON.stringify(
          {
            _note:
              "Encrypted JWE Access Token (no custom AUTH0_AUDIENCE configured). Add AUTH0_AUDIENCE to receive a decodable JWT payload.",
            header,
          },
          null,
          2
        ),
      };
    }

    return {
      type: "JWE / Opaque",
      formatted: "// Opaque token string (cannot be base64-decoded into JSON)",
    };
  } catch {
    return {
      type: "JWE / Opaque",
      formatted: "// Unable to decode token payload as JSON",
    };
  }
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={`Copy ${label}`}
      className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-gray-500 hover:bg-gray-100 hover:text-gray-800 transition-colors cursor-pointer"
    >
      {copied ? (
        <>
          <svg className="w-3 h-3 text-emerald-600" viewBox="0 0 20 20" fill="currentColor">
            <path
              fillRule="evenodd"
              d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
              clipRule="evenodd"
            />
          </svg>
          <span className="text-emerald-600">Copied</span>
        </>
      ) : (
        <>
          <svg
            className="w-3 h-3"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            viewBox="0 0 24 24"
          >
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
            <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
          </svg>
          <span>Copy</span>
        </>
      )}
    </button>
  );
}

export default function TokenInspector({ idToken, accessToken }: TokenInspectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"id" | "access">("id");

  const currentToken = activeTab === "id" ? idToken : accessToken;
  const decoded = decodeToken(currentToken);

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-[92vw] sm:max-w-[540px] w-full pointer-events-none flex flex-col items-end">
      {/* Trigger Pill */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-white/95 backdrop-blur border border-gray-200/90 shadow-sm px-3.5 py-1.5 text-xs font-medium text-gray-700 hover:border-gray-300 hover:text-gray-950 transition-all cursor-pointer"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        <span>Session Tokens</span>
        <svg
          className={`w-3.5 h-3.5 text-gray-400 transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
        </svg>
      </button>

      {/* Collapsible Drawer */}
      {isOpen && (
        <div className="pointer-events-auto mt-2 w-full rounded-2xl bg-white border border-gray-200/90 shadow-[0_8px_32px_rgba(0,0,0,0.08)] overflow-hidden text-xs">
          {/* Header Tabs */}
          <div className="flex items-center justify-between border-b border-gray-100 px-3 py-2 bg-gray-50/60">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setActiveTab("id")}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                  activeTab === "id"
                    ? "bg-white text-gray-900 shadow-2xs border border-gray-200/70"
                    : "text-gray-500 hover:text-gray-800"
                }`}
              >
                ID Token
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("access")}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                  activeTab === "access"
                    ? "bg-white text-gray-900 shadow-2xs border border-gray-200/70"
                    : "text-gray-500 hover:text-gray-800"
                }`}
              >
                Access Token
              </button>
            </div>

            <span className="text-[10px] uppercase tracking-wider text-gray-400 font-medium px-1.5">
              {decoded.type}
            </span>
          </div>

          {/* Token Content */}
          <div className="p-3.5 space-y-3 max-h-[68vh] overflow-y-auto">
            {/* Raw / Encrypted String */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-medium text-gray-500">
                  Raw Token (Signed / Encrypted)
                </span>
                {currentToken && <CopyButton text={currentToken} label="raw token" />}
              </div>
              <pre className="rounded-lg bg-gray-50 border border-gray-100 p-2.5 font-mono text-[11px] text-gray-600 break-all whitespace-pre-wrap max-h-24 overflow-y-auto leading-relaxed">
                {currentToken ?? "—"}
              </pre>
            </div>

            {/* Decoded Payload */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-medium text-gray-500">
                  Decoded Claims (JSON)
                </span>
                <CopyButton text={decoded.formatted} label="decoded JSON" />
              </div>
              <pre className="rounded-lg bg-gray-950 text-gray-100 p-3 font-mono text-[11px] overflow-x-auto max-h-72 overflow-y-auto leading-relaxed">
                {decoded.formatted}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}