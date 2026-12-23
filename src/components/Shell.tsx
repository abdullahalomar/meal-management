"use client";

import { Logo } from "@/components/Logo";
import { createContext, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Nav } from "./Nav";
import { useLang } from "./LangProvider";
import { Toggles } from "./ThemeToggle";
import { logout, type Me } from "@/lib/client";

const UserContext = createContext<Me | null>(null);
export const useMe = () => useContext(UserContext);

const BARE_PAGES = ["/login", "/pending", "/reset-password"];

// Loads the logged-in account and wraps every page (except login/pending) in the sidebar layout
export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const bare = BARE_PAGES.includes(pathname);
  const [me, setMe] = useState<Me | null>(null);
  const { tr } = useLang();

  useEffect(() => {
    if (bare) return;
    fetch("/api/auth/me", { cache: "no-store" })
      .then(async (r) => {
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        if (r.status === 401) return void (window.location.href = "/login");
        const user = (await r.json()) as Me;
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        if (user.status !== "approved") return void (window.location.href = "/pending");
        setMe(user);
      })
      .catch(() => {});
  }, [bare]);

  if (bare) return <>{children}</>;

  return (
    <UserContext.Provider value={me}>
      <div className="mx-auto flex min-h-screen max-w-7xl flex-col md:flex-row">
        <aside className="border-b border-slate-200 bg-white/80 p-3 md:sticky md:top-0 md:flex md:h-screen md:w-60 md:shrink-0 md:flex-col md:border-b-0 md:border-r md:p-4">
          <div className="mb-3 flex items-center gap-2 px-2 md:mb-6">
            <Logo size={36} />
            <div className="flex-1">
              <div className="font-bold leading-tight text-slate-900">Meal Management</div>
              <div className="text-xs text-slate-500">{tr("Your mess, fully tracked", "বাসার পুরো হিসাব")}</div>
            </div>
            <Toggles className="md:hidden" />
            <button onClick={logout} className="rounded-lg px-2 py-1 text-xs text-slate-500 hover:bg-slate-100 md:hidden">
              {tr("Log out", "লগআউট")}
            </button>
          </div>
          <Nav isAdmin={me?.role === "admin"} />
          <div className="mt-auto hidden border-t border-slate-200 pt-3 md:block">
            <Toggles className="mb-3 px-3" />
            {me && (
              <div className="mb-2 px-3">
                <div className="truncate text-sm font-semibold text-slate-800">{me.name}</div>
                <div className="text-xs text-slate-500">{me.role === "admin" ? tr("Admin", "অ্যাডমিন") : tr("Member", "মেম্বার")}</div>
              </div>
            )}
            <button onClick={logout} className="w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-500 hover:bg-slate-100">
              ⎋ {tr("Log out", "লগআউট")}
            </button>
          </div>
        </aside>
        <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
      </div>
    </UserContext.Provider>
  );
}
