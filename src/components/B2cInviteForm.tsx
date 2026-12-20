"use client";

import { useState, type FormEvent } from "react";

type InviteResult =
  | { ok: true; userId: string; email: string }
  | { ok: false; error: string };

export default function B2cInviteForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<InviteResult | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setResult(null);

    try {
      const res = await fetch("/api/b2c/invite", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });

      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; userId?: string; email?: string; error?: string }
        | null;

      if (!res.ok || !data?.ok || !data.userId) {
        setResult({
          ok: false,
          error: data?.error ?? `Request failed (${res.status})`,
        });
        return;
      }

      setResult({
        ok: true,
        userId: data.userId,
        email: data.email ?? email.trim(),
      });
      setEmail("");
    } catch (err) {
      setResult({
        ok: false,
        error: err instanceof Error ? err.message : "Network error",
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="w-full space-y-2.5">
      <label
        htmlFor="b2c-invite-email"
        className="block text-[11px] font-medium text-gray-500"
      >
        Invite B2C user
      </label>

      <div className="flex gap-2">
        <input
          id="b2c-invite-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="user@example.com"
          className="flex-1 min-w-0 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-gray-900 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading}
          className="shrink-0 rounded-xl bg-gray-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-gray-800 disabled:opacity-50 transition-colors cursor-pointer"
        >
          {loading ? "Sending…" : "Invite"}
        </button>
      </div>

      {result && (
        <div
          role="status"
          className={`rounded-xl px-3 py-2 text-[11px] leading-relaxed break-all ${
            result.ok
              ? "bg-emerald-50 text-emerald-800 border border-emerald-200/70"
              : "bg-red-50 text-red-700 border border-red-200/70"
          }`}
        >
          {result.ok ? (
            <>
              Invited <span className="font-medium">{result.email}</span> · User
              ID: <code className="font-mono">{result.userId}</code>
            </>
          ) : (
            result.error
          )}
        </div>
      )}
    </form>
  );
}