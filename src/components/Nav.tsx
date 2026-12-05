"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const links = [
  { href: "/", label: "ড্যাশবোর্ড", icon: "◧" },
  { href: "/members", label: "মেম্বার", icon: "👥" },
  { href: "/meals", label: "মিল এন্ট্রি", icon: "🍽" },
  { href: "/deposits", label: "জমা টাকা", icon: "💰" },
  { href: "/bazar", label: "বাজার খরচ", icon: "🛒" },
  { href: "/bills", label: "কমন বিল", icon: "🧾" },
  { href: "/report", label: "মাসিক হিসাব", icon: "📊" },
];

export function Nav() {
  const pathname = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
      {links.map((l) => {
        const active = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
              active ? "bg-emerald-600 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            <span className="w-5 text-center">{l.icon}</span>
            {l.label}
          </Link>
        );
      })}
    </nav>
  );
}
