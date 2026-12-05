"use client";

import { useState } from "react";
import { api } from "@/lib/client";
import { btnCls, inputCls } from "@/components/ui";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api("/api/login", { method: "POST", json: { password } });
      const next = new URLSearchParams(window.location.search).get("next");
      // full reload so every page refetches with the new cookie; only allow local paths
      window.location.href = next?.startsWith("/") && !next.startsWith("//") ? next : "/";
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen place-items-center p-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-emerald-600 text-xl text-white">🍛</div>
          <div>
            <h1 className="text-lg font-bold text-slate-900">মিল ম্যানেজার</h1>
            <p className="text-sm text-slate-500">বাসার পাসওয়ার্ড দিয়ে ঢুকুন</p>
          </div>
        </div>
        <label className="mb-1 block text-sm text-slate-600">পাসওয়ার্ড</label>
        <input
          type="password"
          autoFocus
          autoComplete="current-password"
          className={inputCls}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <p className="mt-2 text-sm text-rose-600">{error}</p>}
        <button className={`${btnCls} mt-4 w-full`} disabled={loading || !password}>
          {loading ? "যাচাই হচ্ছে…" : "লগইন"}
        </button>
      </form>
    </div>
  );
}
