import type { Metadata } from "next";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { Noto_Sans_Bengali, Open_Sans } from "next/font/google";
import "./globals.css";
import { MonthProvider } from "@/components/MonthProvider";
import { Shell } from "@/components/Shell";
import { LangProvider } from "@/components/LangProvider";
import { themeScript } from "@/components/ThemeToggle";
import { LANG_COOKIE, isLang } from "@/lib/constants";

// Open Sans everywhere. It has no Bangla letters, so the browser takes just those from
// Noto Sans Bengali, which is drawn to match Open Sans
const openSans = Open_Sans({ variable: "--font-open-sans", subsets: ["latin"] });
const bangla = Noto_Sans_Bengali({ variable: "--font-bangla", subsets: ["bengali"] });

export const metadata: Metadata = {
  title: "Meal Management",
  description: "Track meals, bazar, deposits and shared bills for your mess",
};

// Language comes from a cookie (English unless the reader picked বাংলা)
async function WithLang({ children }: { children: React.ReactNode }) {
  const saved = (await cookies()).get(LANG_COOKIE)?.value;
  return <LangProvider lang={isLang(saved) ? saved : "en"}>{children}</LangProvider>;
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${openSans.variable} ${bangla.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full font-sans">
        {/* The app reads the language cookie and today's date while rendering, so it renders per request */}
        <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading…</div>}>
          <WithLang>
            <MonthProvider>
              <Shell>{children}</Shell>
            </MonthProvider>
          </WithLang>
        </Suspense>
      </body>
    </html>
  );
}
