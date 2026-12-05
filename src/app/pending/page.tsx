"use client";

import { useEffect, useState } from "react";
import { logout, type Me } from "@/lib/client";
import { btnCls, btnGhostCls } from "@/components/ui";
import { useLang } from "@/components/LangProvider";
import { Toggles } from "@/components/ThemeToggle";

export default function PendingPage() {
  const [me, setMe] = useState<Me | null>(null);
  const { tr } = useLang();

  useEffect(() => {
    fetch("/api/auth/me", { cache: "no-store" })
      .then(async (r) => {
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        if (r.status === 401) return void (window.location.href = "/login");
        const user = (await r.json()) as Me;
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        if (user.status === "approved") return void (window.location.href = "/");
        setMe(user);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="grid min-h-screen place-items-center p-4">
      <Toggles className="fixed right-4 top-4" />
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
        <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-amber-50 text-2xl">⏳</div>
        <h1 className="text-lg font-bold text-slate-900">{me ? tr(`Please wait, ${me.name}`, `${me.name}, অপেক্ষা করুন`) : tr("Please wait", "অপেক্ষা করুন")}</h1>
        <p className="mt-2 text-sm text-slate-500">
          {tr(
            "Your account has been created. Once an admin approves it you can view the accounts and add entries.",
            "আপনার অ্যাকাউন্ট খোলা হয়েছে। অ্যাডমিন অনুমোদন দিলেই আপনি হিসাব দেখতে ও এন্ট্রি দিতে পারবেন।"
          )}
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <button className={btnCls} onClick={() => window.location.reload()}>{tr("Check again", "আবার দেখুন")}</button>
          <button className={btnGhostCls} onClick={logout}>{tr("Log out", "লগআউট")}</button>
        </div>
      </div>
    </div>
  );
}
