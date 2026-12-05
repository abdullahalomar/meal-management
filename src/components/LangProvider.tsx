"use client";

import { createContext, useContext, useEffect, useMemo } from "react";
import { LANG_COOKIE, digits, formatNum, formatTaka, monthLabel, type Lang } from "@/lib/constants";

const LangContext = createContext<Lang>("en");

export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

// tr("English", "বাংলা") picks the text for the current language; the number helpers follow it too
export function useLang() {
  const lang = useContext(LangContext);
  return useMemo(
    () => ({
      lang,
      tr: (en: string, bn: string) => (lang === "bn" ? bn : en),
      digits: (v: string | number) => digits(v, lang),
      formatTaka: (v: number) => formatTaka(v, lang),
      formatNum: (v: number, maxDigits?: number) => formatNum(v, lang, maxDigits),
      monthLabel: (month: string) => monthLabel(month, lang),
    }),
    [lang]
  );
}

// The server reads the cookie on the next request, so a reload switches every page at once
export function setLang(lang: Lang) {
  document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=31536000; samesite=lax`;
  window.location.reload();
}
