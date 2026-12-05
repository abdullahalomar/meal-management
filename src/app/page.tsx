"use client";

import Link from "next/link";
import { useData } from "@/lib/useData";
import { useMonth } from "@/components/MonthProvider";
import { BalanceBadge } from "@/components/BalanceBadge";
import { Card, Empty, PageHeader, Stat, tdCls, thCls } from "@/components/ui";
import { formatNum, formatTaka, monthLabel, toBn } from "@/lib/constants";
import type { MonthReport } from "@/lib/report";

export default function Dashboard() {
  const { month } = useMonth();
  const { data: r } = useData<MonthReport>(`/api/report?month=${month}`);

  return (
    <>
      <PageHeader title="ড্যাশবোর্ড" subtitle={`${monthLabel(month)} মাসের সারসংক্ষেপ`} />
      {!r ? (
        <p className="text-sm text-slate-500">লোড হচ্ছে…</p>
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Stat label="মিল রেট" value={formatTaka(r.mealRate)} hint="মোট বাজার ÷ মোট মিল" tone="emerald" />
            <Stat label="মোট মিল" value={formatNum(r.totalMeals)} hint="সকাল ০.৫ + দুপুর ১ + রাত ১" />
            <Stat label="মোট বাজার খরচ" value={formatTaka(r.totalBazar)} tone="amber" />
            <Stat label="মোট জমা" value={formatTaka(r.totalDeposit)} />
            <Stat label="মোট কমন বিল" value={formatTaka(r.totalCommonBills)} hint={`জনপ্রতি ${formatTaka(r.commonBillPerMember)}`} tone="sky" />
            <Stat
              label="ক্যাশে আছে"
              value={formatTaka(r.cashInHand)}
              hint="জমা − বাজার − কমন বিল"
              tone={r.cashInHand >= 0 ? "emerald" : "rose"}
            />
          </div>

          <Card title="মেম্বারদের অবস্থা" action={<Link href="/report" className="text-sm font-medium text-emerald-700 hover:underline">বিস্তারিত হিসাব →</Link>}>
            {r.members.length === 0 ? (
              <Empty>
                এখনো কোনো মেম্বার নেই। <Link href="/members" className="font-semibold text-emerald-700 underline">মেম্বার যোগ করুন</Link>
              </Empty>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="border-b border-slate-200">
                    <tr>
                      <th className={thCls}>মেম্বার</th>
                      <th className={`${thCls} text-right`}>মিল</th>
                      <th className={`${thCls} text-right`}>মোট খরচ</th>
                      <th className={`${thCls} text-right`}>জমা</th>
                      <th className={`${thCls} text-right`}>অবস্থা</th>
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
              { href: "/meals", title: "আজকের মিল দিন", text: "কে কোন বেলা খেলো টিক দিন" },
              { href: "/deposits", title: "টাকা জমা নিন", text: `এই মাসে ${toBn(r.members.filter((m) => m.deposit > 0).length)} জন জমা দিয়েছে` },
              { href: "/bazar", title: "বাজার খরচ লিখুন", text: "বাজার থেকেই মিল রেট বের হয়" },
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
