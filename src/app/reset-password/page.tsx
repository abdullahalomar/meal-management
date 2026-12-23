"use client";

import { Logo } from "@/components/Logo";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { btnCls, inputCls } from "@/components/ui";
import { useLang } from "@/components/LangProvider";
import { Toggles } from "@/components/ThemeToggle";

// Opened from the one-time link an admin shares: /reset-password?token=...
export default function ResetPasswordPage() {
  const { tr } = useLang();
  const [token, setToken] = useState("");
  const [name, setName] = useState<string | null>(null);
  const [linkError, setLinkError] = useState("");
  const [form, setForm] = useState({ password: "", confirm: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("token") ?? "";
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the token from the link once
    setToken(t);
    api<{ name: string }>(`/api/auth/reset?token=${encodeURIComponent(t)}`)
      .then((d) => setName(d.name))
      .catch((err) => setLinkError((err as Error).message));
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm) return setError(tr("The two passwords don't match", "দুইটা পাসওয়ার্ড মিলছে না"));
    setLoading(true);
    try {
      await api("/api/auth/reset", { method: "POST", json: { token, password: form.password } });
      // full reload so the app starts with the new session
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = "/";
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen place-items-center p-4">
      <Toggles className="fixed right-4 top-4" />
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center gap-3">
          <Logo size={44} />
          <div>
            <h1 className="text-lg font-bold text-slate-900">{tr("Set a new password", "নতুন পাসওয়ার্ড দিন")}</h1>
            <p className="text-sm text-slate-500">Meal Management</p>
          </div>
        </div>

        {linkError ? (
          <>
            <p className="rounded-xl bg-rose-50 p-4 text-sm text-rose-700">{linkError}</p>
            <a href="/login" className="mt-4 inline-block text-sm font-medium text-emerald-700 hover:underline">
              ← {tr("Back to log in", "লগইনে ফিরে যান")}
            </a>
          </>
        ) : name === null ? (
          <p className="text-sm text-slate-500">{tr("Checking the link…", "লিংক যাচাই হচ্ছে…")}</p>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <p className="text-sm text-slate-600">{tr(`Hi ${name}, choose a new password.`, `${name}, নতুন একটা পাসওয়ার্ড দিন।`)}</p>
            <div>
              <label className="mb-1 block text-sm text-slate-600">{tr("New password", "নতুন পাসওয়ার্ড")}</label>
              <input
                type="password"
                className={inputCls}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                autoComplete="new-password"
                placeholder={tr("At least 6 characters", "কমপক্ষে ৬ অক্ষর")}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm text-slate-600">{tr("Confirm new password", "আবার নতুন পাসওয়ার্ড")}</label>
              <input
                type="password"
                className={inputCls}
                value={form.confirm}
                onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                autoComplete="new-password"
              />
            </div>
            {error && <p className="text-sm text-rose-600">{error}</p>}
            <button className={`${btnCls} w-full`} disabled={loading}>
              {loading ? tr("Please wait…", "অপেক্ষা করুন…") : tr("Save password and log in", "পাসওয়ার্ড সেভ করে লগইন")}
            </button>
            <p className="text-xs text-slate-500">
              {tr("This logs you out on every other device.", "এতে অন্য সব ডিভাইস থেকে লগআউট হয়ে যাবে।")}
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
