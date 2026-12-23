"use client";

import { Logo } from "@/components/Logo";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { btnCls, inputCls } from "@/components/ui";
import { useLang } from "@/components/LangProvider";
import { Toggles } from "@/components/ThemeToggle";

const ERRORS: Record<string, [string, string]> = {
  google_failed: ["Couldn't sign in with Google. Please try again.", "Google দিয়ে লগইন করা যায়নি। আবার চেষ্টা করুন।"],
  google_off: ["Google sign-in isn't turned on yet.", "Google লগইন এখনো চালু করা হয়নি।"],
};

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "register" | "forgot">("login");
  const [form, setForm] = useState({ name: "", phone: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [google, setGoogle] = useState(false);
  const [sent, setSent] = useState(false);
  const { tr } = useLang();

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("error");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- show error passed back from the Google callback
    if (code) setError(tr(...(ERRORS[code] ?? ["Couldn't log in", "লগইন করা যায়নি"])));
    fetch("/api/auth/providers")
      .then((r) => r.json())
      .then((d) => setGoogle(!!d.google))
      .catch(() => {});
  }, [tr]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (mode === "forgot") {
        await api("/api/auth/forgot", { method: "POST", json: { phone: form.phone } });
        setSent(true);
        setLoading(false);
        return;
      }
      await api(`/api/auth/${mode}`, { method: "POST", json: form });
      const next = new URLSearchParams(window.location.search).get("next");
      // full reload so every page refetches with the new session; only allow local paths
      window.location.href = next?.startsWith("/") && !next.startsWith("//") ? next : "/";
    } catch (err) {
      setError((err as Error).message);
      setLoading(false);
    }
  }

  const switchMode = (m: typeof mode) => {
    setMode(m);
    setError("");
    setSent(false);
  };

  const tab = (m: typeof mode, label: string) => (
    <button
      type="button"
      onClick={() => switchMode(m)}
      className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${mode === m ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}
    >
      {label}
    </button>
  );

  return (
    <div className="grid min-h-screen place-items-center p-4">
      <Toggles className="fixed right-4 top-4" />
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center gap-3">
          <Logo size={44} />
          <div>
            <h1 className="text-lg font-bold text-slate-900">Meal Management</h1>
            <p className="text-sm text-slate-500">{tr("Your mess, fully tracked", "বাসার পুরো হিসাব")}</p>
          </div>
        </div>

        {mode === "forgot" ? (
          <div className="mb-5">
            <h2 className="font-semibold text-slate-900">{tr("Forgot password", "পাসওয়ার্ড ভুলে গেছেন")}</h2>
            <p className="mt-1 text-sm text-slate-500">
              {tr(
                "Enter your mobile number. An admin will see your request and give you a link to set a new password.",
                "আপনার মোবাইল নম্বর দিন। অ্যাডমিন আপনার অনুরোধ দেখে নতুন পাসওয়ার্ড দেওয়ার একটা লিংক দেবেন।"
              )}
            </p>
          </div>
        ) : (
          <div className="mb-5 flex gap-1 rounded-xl bg-slate-100 p-1">
            {tab("login", tr("Log in", "লগইন"))}
            {tab("register", tr("Sign up", "নতুন অ্যাকাউন্ট"))}
          </div>
        )}

        {sent ? (
          <div className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
            <div className="font-semibold">✓ {tr("Request sent", "অনুরোধ পাঠানো হয়েছে")}</div>
            <p className="mt-1">
              {tr(
                "If this number has an account, the admins can now see your request. Ask an admin for your reset link.",
                "এই নম্বরে অ্যাকাউন্ট থাকলে অ্যাডমিনরা এখন আপনার অনুরোধ দেখতে পাবেন। রিসেট লিংকের জন্য অ্যাডমিনকে বলুন।"
              )}
            </p>
          </div>
        ) : (

        <form onSubmit={submit} className="space-y-3">
          {mode === "register" && (
            <div>
              <label className="mb-1 block text-sm text-slate-600">{tr("Your name", "আপনার নাম")}</label>
              <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoComplete="name" />
            </div>
          )}
          <div>
            <label className="mb-1 block text-sm text-slate-600">{tr("Mobile number", "মোবাইল নম্বর")}</label>
            <input
              type="tel"
              inputMode="tel"
              className={inputCls}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="01XXXXXXXXX"
              autoComplete="tel"
            />
          </div>
          {mode !== "forgot" && (
          <div>
            <div className="mb-1 flex items-baseline justify-between">
              <label className="block text-sm text-slate-600">{tr("Password", "পাসওয়ার্ড")}</label>
              {mode === "login" && (
                <button type="button" onClick={() => switchMode("forgot")} className="text-xs font-medium text-emerald-700 hover:underline">
                  {tr("Forgot password?", "পাসওয়ার্ড ভুলে গেছেন?")}
                </button>
              )}
            </div>
            <input
              type="password"
              className={inputCls}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              placeholder={mode === "register" ? tr("At least 6 characters", "কমপক্ষে ৬ অক্ষর") : ""}
            />
          </div>
          )}
          {error && <p className="text-sm text-rose-600">{error}</p>}
          <button className={`${btnCls} w-full`} disabled={loading}>
            {loading
              ? tr("Please wait…", "অপেক্ষা করুন…")
              : mode === "login"
                ? tr("Log in", "লগইন")
                : mode === "register"
                  ? tr("Create account", "অ্যাকাউন্ট খুলুন")
                  : tr("Send request", "অনুরোধ পাঠান")}
          </button>
        </form>
        )}

        {mode === "forgot" && (
          <button type="button" onClick={() => switchMode("login")} className="mt-4 text-sm font-medium text-emerald-700 hover:underline">
            ← {tr("Back to log in", "লগইনে ফিরে যান")}
          </button>
        )}

        {google && mode !== "forgot" && (
          <>
            <div className="my-4 flex items-center gap-3 text-xs text-slate-400">
              <div className="h-px flex-1 bg-slate-200" />
              {tr("or", "অথবা")}
              <div className="h-px flex-1 bg-slate-200" />
            </div>
            <a
              href="/api/auth/google"
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <GoogleIcon /> {tr("Continue with Google", "Google দিয়ে চালিয়ে যান")}
            </a>
          </>
        )}

        {mode === "register" && (
          <p className="mt-4 text-xs text-slate-500">{tr("After signing up, you can see the accounts once an admin approves you.", "নতুন অ্যাকাউন্ট খোলার পর অ্যাডমিন অনুমোদন দিলে তবেই হিসাব দেখতে পারবেন।")}</p>
        )}
      </div>
    </div>
  );
}
