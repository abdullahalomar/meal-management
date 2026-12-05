"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Nav } from "./Nav";

// Sidebar layout for every page except the login screen
export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [showLogout, setShowLogout] = useState(false);

  useEffect(() => {
    fetch("/api/session")
      .then((r) => r.json())
      .then((d) => setShowLogout(!!d.authEnabled))
      .catch(() => {});
  }, []);

  if (pathname === "/login") return <>{children}</>;

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    // full reload so no page keeps showing data from the old session
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = "/login";
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-7xl flex-col md:flex-row">
      <aside className="border-b border-slate-200 bg-white/80 p-3 md:sticky md:top-0 md:flex md:h-screen md:w-60 md:shrink-0 md:flex-col md:border-b-0 md:border-r md:p-4">
        <div className="mb-3 flex items-center gap-2 px-2 md:mb-6">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-600 text-lg text-white">🍛</div>
          <div className="flex-1">
            <div className="font-bold leading-tight text-slate-900">মিল ম্যানেজার</div>
            <div className="text-xs text-slate-500">বাসার পুরো হিসাব</div>
          </div>
          {showLogout && (
            <button onClick={logout} className="rounded-lg px-2 py-1 text-xs text-slate-500 hover:bg-slate-100 md:hidden">
              লগআউট
            </button>
          )}
        </div>
        <Nav />
        {showLogout && (
          <button
            onClick={logout}
            className="mt-auto hidden rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-500 hover:bg-slate-100 md:block"
          >
            ⎋ লগআউট
          </button>
        )}
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
    </div>
  );
}
