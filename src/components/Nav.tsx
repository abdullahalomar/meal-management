"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLang } from "./LangProvider";

const links = [
  { href: "/", en: "Dashboard", bn: "ড্যাশবোর্ড", icon: "◧" },
  { href: "/members", en: "Members", bn: "মেম্বার", icon: "👥" },
  { href: "/meals", en: "Meal entry", bn: "মিল এন্ট্রি", icon: "🍽" },
  { href: "/deposits", en: "Deposits", bn: "জমা টাকা", icon: "💰" },
  { href: "/bazar", en: "Bazar costs", bn: "বাজার খরচ", icon: "🛒" },
  { href: "/bills", en: "Shared bills", bn: "কমন বিল", icon: "🧾" },
  { href: "/report", en: "Monthly report", bn: "মাসিক হিসাব", icon: "📊" },
];

const adminLink = { href: "/admin", en: "Admin panel", bn: "অ্যাডমিন প্যানেল", icon: "🛡" };

export function Nav({ isAdmin }: { isAdmin: boolean }) {
  const pathname = usePathname();
  const { tr } = useLang();
  return (
    <nav className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
      {(isAdmin ? [...links, adminLink] : links).map((l) => {
        const active = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
              active ? "bg-emerald-600 text-white shadow-sm dark:bg-[#059669]" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <span className="w-5 text-center">{l.icon}</span>
            {tr(l.en, l.bn)}
          </Link>
        );
      })}
    </nav>
  );
}
