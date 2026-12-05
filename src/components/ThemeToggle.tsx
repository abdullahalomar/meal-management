"use client";

import { useEffect, useState } from "react";
import { setLang, useLang } from "./LangProvider";

export const THEME_KEY = "mm_theme";

// Runs before paint (from the root layout) so a saved dark theme never flashes light
export const themeScript = `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}`;

export function ThemeToggle({ className = "" }: { className?: string }) {
  const { tr } = useLang();
  const [dark, setDark] = useState<boolean | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the theme the inline script applied
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggle() {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem(THEME_KEY, next ? "dark" : "light");
    } catch {}
    setDark(next);
  }

  return (
    <button
      onClick={toggle}
      className={`grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-sm hover:bg-slate-100 ${className}`}
      aria-label={dark ? tr("Switch to light mode", "লাইট মোড") : tr("Switch to dark mode", "ডার্ক মোড")}
      title={dark ? tr("Light mode", "লাইট মোড") : tr("Dark mode", "ডার্ক মোড")}
    >
      {dark ? "☀️" : "🌙"}
    </button>
  );
}

export function LangToggle({ className = "" }: { className?: string }) {
  const { lang } = useLang();
  return (
    <div className={`flex h-8 rounded-lg border border-slate-200 p-0.5 text-xs font-semibold ${className}`} role="group" aria-label="Language">
      {(["en", "bn"] as const).map((l) => (
        <button
          key={l}
          onClick={() => l !== lang && setLang(l)}
          className={`rounded-md px-2 ${l === lang ? "bg-emerald-600 text-white dark:bg-[#059669]" : "text-slate-500 hover:bg-slate-100"}`}
          aria-pressed={l === lang}
        >
          {l === "en" ? "EN" : "বাং"}
        </button>
      ))}
    </div>
  );
}

export function Toggles({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      <LangToggle />
      <ThemeToggle />
    </div>
  );
}
