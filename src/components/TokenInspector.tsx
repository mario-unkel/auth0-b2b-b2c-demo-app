"use client";

import { useEffect, useState } from "react";

export interface DPoPReference {
  enabled: boolean;
  alg: "ES256";
  jkt: string | null;
  binding: "cnf.jkt (RFC 9449)";
}

interface TokenInspectorProps {
  idToken: string | null;
  accessToken: string | null;
  dpop?: DPoPReference | null;
}

type DecodedSections =
  | {
      type: "JWT";
      headerJson: string;
      payloadJson: string;
      signature: string;
      note?: string;
    }
  | {
      type: "JWE / Opaque";
      headerJson: string;
      payloadJson: string;
      signature: string;
      note: string;
    }
  | {
      type: "Missing";
      headerJson: string;
      payloadJson: string;
      signature: string;
      note: string;
    };

function decodeBase64Url(str: string): Record<string, unknown> {
  const base64 = str.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
  const binary = atob(base64);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
}

function decodeToken(token: string | null): DecodedSections {
  if (!token) {
    return {
      type: "Missing",
      headerJson: "// No header available",
      payloadJson: "// No payload available",
      signature: "—",
      note: "No token available in current session.",
    };
  }

  const parts = token.split(".");

  try {
    // Standard 3-part signed JWT (header.payload.signature)
    if (parts.length === 3) {
      const header = decodeBase64Url(parts[0]);
      const payload = decodeBase64Url(parts[1]);
      return {
        type: "JWT",
        headerJson: JSON.stringify(header, null, 2),
        payloadJson: JSON.stringify(payload, null, 2),
        signature: parts[2] || "—",
      };
    }

    // 5-part encrypted JWE (common for Auth0 Access Tokens without custom audience)
    if (parts.length === 5) {
      const header = decodeBase64Url(parts[0]);
      return {
        type: "JWE / Opaque",
        headerJson: JSON.stringify(header, null, 2),
        payloadJson: "// Encrypted JWE ciphertext (cannot be decoded without decryption key)",
        signature: parts[4] || "—",
        note: "Encrypted JWE Access Token (no custom AUTH0_AUDIENCE configured). Add AUTH0_AUDIENCE to receive a decodable JWT payload.",
      };
    }

    return {
      type: "JWE / Opaque",
      headerJson: "// Opaque token (no JWT header)",
      payloadJson: "// Opaque token string (cannot be base64-decoded into JSON)",
      signature: "—",
      note: "Opaque token format.",
    };
  } catch {
    return {
      type: "JWE / Opaque",
      headerJson: "// Unable to decode header",
      payloadJson: "// Unable to decode payload as JSON",
      signature: parts[2] ?? "—",
      note: "Token decoding failed.",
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

export default function TokenInspector({
  idToken,
  accessToken,
  dpop,
}: TokenInspectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"id" | "access">("id");

  const currentToken = activeTab === "id" ? idToken : accessToken;
  const decoded = decodeToken(currentToken);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  return (
    <div className="relative inline-flex flex-col items-end">
      {/* Header Trigger Pill (sits inline next to Sign out) */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors cursor-pointer"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        <span>Tokens</span>
        {dpop?.enabled && (
          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
            DPoP
          </span>
        )}
      </button>

      {/* Anchored Popover Drawer */}
      {isOpen && (
        <div className="absolute right-0 top-full z-50 mt-2 w-[92vw] max-w-[540px] rounded-2xl bg-white border border-gray-200/90 shadow-[0_8px_32px_rgba(0,0,0,0.08)] overflow-hidden text-xs">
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

            <div className="flex items-center gap-1.5">
              {dpop?.enabled && (
                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
                  DPoP · {dpop.alg}
                </span>
              )}
              <span className="text-[10px] uppercase tracking-wider text-gray-400 font-medium px-1">
                {decoded.type}
              </span>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded px-1.5 py-0.5 text-[11px] text-gray-500 hover:bg-gray-200/70 hover:text-gray-900 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>

          {/* Token Content */}
          <div className="p-3.5 space-y-3 max-h-[68vh] overflow-y-auto">
            {dpop?.enabled && (
              <div className="flex items-center justify-between rounded-lg border border-gray-100 bg-gray-50/70 px-2.5 py-1.5 text-[11px] text-gray-600">
                <span className="font-mono">
                  cnf.jkt: {dpop.jkt ?? "server-managed"}
                </span>
                <span className="text-[10px] text-gray-400">{dpop.alg}</span>
              </div>
            )}

            {decoded.note && (
              <p className="rounded-lg border border-amber-200/80 bg-amber-50/70 px-2.5 py-2 text-[11px] text-amber-900">
                {decoded.note}
              </p>
            )}

            {/* Header Section */}
            <section className="rounded-xl border border-rose-200/80 bg-rose-50/30 p-2.5">
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-rose-500" />
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-rose-800">
                    Header
                  </span>
                </div>
                <CopyButton text={decoded.headerJson} label="header JSON" />
              </div>
              <pre className="rounded-lg bg-gray-950 text-rose-200 p-2.5 font-mono text-[11px] overflow-x-auto max-h-36 overflow-y-auto leading-relaxed">
                {decoded.headerJson}
              </pre>
            </section>

            {/* Payload Section */}
            <section className="rounded-xl border border-violet-200/80 bg-violet-50/30 p-2.5">
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-violet-500" />
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-violet-800">
                    Payload (Claims)
                  </span>
                </div>
                <CopyButton text={decoded.payloadJson} label="payload JSON" />
              </div>
              <pre className="rounded-lg bg-gray-950 text-violet-200 p-2.5 font-mono text-[11px] overflow-x-auto max-h-60 overflow-y-auto leading-relaxed">
                {decoded.payloadJson}
              </pre>
            </section>

            {/* Signature / DPoP Binding Section */}
            <section className="rounded-xl border border-sky-200/80 bg-sky-50/30 p-2.5">
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-sky-500" />
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-sky-900">
                    Signature & DPoP Binding
                  </span>
                </div>
                <CopyButton text={decoded.signature} label="signature" />
              </div>

              {dpop?.enabled && (
                <div className="mb-2 rounded-lg border border-sky-200/70 bg-white px-2.5 py-2 font-mono text-[11px] text-slate-700 space-y-0.5">
                  <div>proof_alg: {dpop.alg}</div>
                  <div>binding: {dpop.binding}</div>
                  <div>jkt: {dpop.jkt ?? "server-managed"}</div>
                </div>
              )}

              <pre className="rounded-lg bg-gray-950 text-sky-200 p-2.5 font-mono text-[11px] break-all whitespace-pre-wrap max-h-24 overflow-y-auto leading-relaxed">
                {decoded.signature}
              </pre>
            </section>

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
          </div>
        </div>
      )}
    </div>
  );
}