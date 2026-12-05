"use client";

import Link from "next/link";
import { useData } from "@/lib/useData";
import { useMonth } from "@/components/MonthProvider";
import { BalanceBadge } from "@/components/BalanceBadge";
import { Card, Empty, PageHeader, Stat, tdCls, thCls } from "@/components/ui";
import { useLang } from "@/components/LangProvider";
import type { MonthReport } from "@/lib/report";

export default function Dashboard() {
  const { month } = useMonth();
  const { tr, digits, formatNum, formatTaka, monthLabel } = useLang();
  const { data: r } = useData<MonthReport>(`/api/report?month=${month}`);

  return (
    <>
      <PageHeader title={tr("Dashboard", "ড্যাশবোর্ড")} subtitle={tr(`Summary for ${monthLabel(month)}`, `${monthLabel(month)} মাসের সারসংক্ষেপ`)} />
      {!r ? (
        <p className="text-sm text-slate-500">{tr("Loading…", "লোড হচ্ছে…")}</p>
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Stat label={tr("Meal rate", "মিল রেট")} value={formatTaka(r.mealRate)} hint={tr("Total bazar ÷ total meals", "মোট বাজার ÷ মোট মিল")} tone="emerald" />
            <Stat label={tr("Total meals", "মোট মিল")} value={formatNum(r.totalMeals)} hint={tr("Breakfast 0.5 + lunch 1 + dinner 1", "সকাল ০.৫ + দুপুর ১ + রাত ১")} />
            <Stat label={tr("Total bazar cost", "মোট বাজার খরচ")} value={formatTaka(r.totalBazar)} tone="amber" />
            <Stat label={tr("Total deposits", "মোট জমা")} value={formatTaka(r.totalDeposit)} />
            <Stat label={tr("Total shared bills", "মোট কমন বিল")} value={formatTaka(r.totalCommonBills)} hint={`${tr("Per person", "জনপ্রতি")} ${formatTaka(r.commonBillPerMember)}`} tone="sky" />
            <Stat
              label={tr("Cash in hand", "ক্যাশে আছে")}
              value={formatTaka(r.cashInHand)}
              hint={tr("Deposits − bazar − shared bills", "জমা − বাজার − কমন বিল")}
              tone={r.cashInHand >= 0 ? "emerald" : "rose"}
            />
          </div>

          <Card title={tr("Member balances", "মেম্বারদের অবস্থা")} action={<Link href="/report" className="text-sm font-medium text-emerald-700 hover:underline">{tr("Full report →", "বিস্তারিত হিসাব →")}</Link>}>
            {r.members.length === 0 ? (
              <Empty>
                {tr("No members yet.", "এখনো কোনো মেম্বার নেই।")} <Link href="/members" className="font-semibold text-emerald-700 underline">{tr("Add members", "মেম্বার যোগ করুন")}</Link>
              </Empty>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="border-b border-slate-200">
                    <tr>
                      <th className={thCls}>{tr("Member", "মেম্বার")}</th>
                      <th className={`${thCls} text-right`}>{tr("Meals", "মিল")}</th>
                      <th className={`${thCls} text-right`}>{tr("Total cost", "মোট খরচ")}</th>
                      <th className={`${thCls} text-right`}>{tr("Deposit", "জমা")}</th>
                      <th className={`${thCls} text-right`}>{tr("Status", "অবস্থা")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {r.members.map((m) => (
                      <tr key={m.id}>
                        <td className={`${tdCls} font-medium text-slate-900`}>{m.name}</td>
                        <td className={`${tdCls} text-right tabular-nums`}>{formatNum(m.totalMeals)}</td>
                        <td className={`${tdCls} text-right tabular-nums`}>{formatTaka(m.totalCost)}</td>
                        <td className={`${tdCls} text-right tabular-nums`}>{formatTaka(m.deposit)}</td>
                        <td className={`${tdCls} text-right`}><BalanceBadge balance={m.balance} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            {[
              { href: "/meals", title: tr("Enter today's meals", "আজকের মিল দিন"), text: tr("Tick who ate which meal", "কে কোন বেলা খেলো টিক দিন") },
              { href: "/deposits", title: tr("Record a deposit", "টাকা জমা নিন"), text: tr(`${digits(r.members.filter((m) => m.deposit > 0).length)} member(s) paid this month`, `এই মাসে ${digits(r.members.filter((m) => m.deposit > 0).length)} জন জমা দিয়েছে`) },
              { href: "/bazar", title: tr("Add bazar cost", "বাজার খরচ লিখুন"), text: tr("The meal rate comes from bazar costs", "বাজার থেকেই মিল রেট বের হয়") },
            ].map((q) => (
              <Link key={q.href} href={q.href} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-emerald-300 hover:shadow">
                <div className="font-semibold text-slate-900">{q.title} →</div>
                <div className="mt-1 text-sm text-slate-500">{q.text}</div>
              </Link>
            ))}
          </div>
        </>
      )}
    </>
  );
}
