import type { Metadata } from "next";
import { Suspense } from "react";
import { Hind_Siliguri } from "next/font/google";
import "./globals.css";
import { MonthProvider } from "@/components/MonthProvider";
import { Shell } from "@/components/Shell";

const bangla = Hind_Siliguri({
  variable: "--font-bangla",
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "মিল ম্যানেজার",
  description: "বাসার মিল, বাজার, জমা ও কমন বিলের হিসাব",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="bn" className={`${bangla.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        {/* The app reads today's date while rendering, so it renders per request */}
        <Suspense fallback={<div className="p-8 text-sm text-slate-500">লোড হচ্ছে…</div>}>
          <MonthProvider>
            <Shell>{children}</Shell>
          </MonthProvider>
        </Suspense>
      </body>
    </html>
  );
}
