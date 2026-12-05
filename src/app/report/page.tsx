"use client";

import { useEffect, useState } from "react";
import { useData } from "@/lib/useData";
import { useMonth } from "@/components/MonthProvider";
import { BalanceBadge } from "@/components/BalanceBadge";
import { Card, Empty, PageHeader, Stat, btnGhostCls, tdCls, thCls } from "@/components/ui";
import { formatNum, formatTaka, monthLabel, toBn } from "@/lib/constants";
import type { MemberReport, MonthReport } from "@/lib/report";

export default function ReportPage() {
  const { month } = useMonth();
  const { data: r } = useData<MonthReport>(`/api/report?month=${month}`);
  const [selected, setSelected] = useState<number | null>(null);
  const member = r?.members.find((m) => m.id === selected) ?? null;

  return (
    <>
      <PageHeader title="মাসিক হিসাব" subtitle="প্রত্যেক মেম্বারের খরচ, জমা আর মাস শেষে কে কত পাবে / দিবে">
        <button className={`${btnGhostCls} print:hidden`} onClick={() => window.print()}>🖨 প্রিন্ট</button>
      </PageHeader>

      {!r ? (
        <p className="text-sm text-slate-500">লোড হচ্ছে…</p>
      ) : (
        <>
          <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="মিল রেট" value={formatTaka(r.mealRate)} hint={`${formatTaka(r.totalBazar)} ÷ ${formatNum(r.totalMeals)} মিল`} tone="emerald" />
            <Stat label="জনপ্রতি কমন বিল" value={formatTaka(r.commonBillPerMember)} hint={`মোট ${formatTaka(r.totalCommonBills)}`} tone="sky" />
            <Stat label="মোট জমা" value={formatTaka(r.totalDeposit)} />
            <Stat
              label="ক্যাশে আছে"
              value={formatTaka(r.cashInHand)}
              hint="মোট জমা − বাজার − কমন বিল"
              tone={r.cashInHand >= 0 ? "emerald" : "rose"}
            />
          </div>

          <Card title={`${monthLabel(month)} — মেম্বার অনুযায়ী হিসাব`}>
            {r.members.length === 0 ? (
              <Empty>এই মাসে কোনো মেম্বার বা হিসাব নেই।</Empty>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="border-b border-slate-200">
                    <tr>
                      <th className={thCls}>মেম্বার</th>
                      <th className={`${thCls} text-center`}>সকাল</th>
                      <th className={`${thCls} text-center`}>দুপুর</th>
                      <th className={`${thCls} text-center`}>রাত</th>
                      <th className={`${thCls} text-right`}>মোট মিল</th>
                      <th className={`${thCls} text-right`}>মিল খরচ</th>
                      <th className={`${thCls} text-right`}>কমন বিল</th>
                      <th className={`${thCls} text-right`}>মোট খরচ</th>
                      <th className={`${thCls} text-right`}>জমা</th>
                      <th className={`${thCls} text-right`}>ফলাফল</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {r.members.map((m) => (
                      <tr key={m.id} className="cursor-pointer hover:bg-slate-50" onClick={() => setSelected(m.id)}>
                        <td className={`${tdCls} font-medium text-slate-900`}>
                          {m.name}
                          {!m.active && <span className="ml-1 text-xs text-slate-400">(নিষ্ক্রিয়)</span>}
                        </td>
                        <td className={`${tdCls} text-center tabular-nums`}>{toBn(m.breakfasts)}</td>
                        <td className={`${tdCls} text-center tabular-nums`}>{toBn(m.lunches)}</td>
                        <td className={`${tdCls} text-center tabular-nums`}>{toBn(m.dinners)}</td>
                        <td className={`${tdCls} text-right font-semibold tabular-nums`}>{formatNum(m.totalMeals)}</td>
                        <td className={`${tdCls} text-right tabular-nums`}>{formatTaka(m.mealCost)}</td>
                        <td className={`${tdCls} text-right tabular-nums`}>{formatTaka(m.commonBillShare)}</td>
                        <td className={`${tdCls} text-right font-semibold tabular-nums`}>{formatTaka(m.totalCost)}</td>
                        <td className={`${tdCls} text-right tabular-nums text-emerald-700`}>{formatTaka(m.deposit)}</td>
                        <td className={`${tdCls} text-right`}><BalanceBadge balance={m.balance} /></td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="border-t-2 border-slate-200 font-bold">
                    <tr>
                      <td className={tdCls}>মোট</td>
                      <td className={`${tdCls} text-center`}>{toBn(r.members.reduce((s, m) => s + m.breakfasts, 0))}</td>
                      <td className={`${tdCls} text-center`}>{toBn(r.members.reduce((s, m) => s + m.lunches, 0))}</td>
                      <td className={`${tdCls} text-center`}>{toBn(r.members.reduce((s, m) => s + m.dinners, 0))}</td>
                      <td className={`${tdCls} text-right`}>{formatNum(r.totalMeals)}</td>
                      <td className={`${tdCls} text-right`}>{formatTaka(r.totalBazar)}</td>
                      <td className={`${tdCls} text-right`}>{formatTaka(r.totalCommonBills)}</td>
                      <td className={`${tdCls} text-right`}>{formatTaka(r.totalCost)}</td>
                      <td className={`${tdCls} text-right`}>{formatTaka(r.totalDeposit)}</td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
            <p className="mt-3 text-xs text-slate-500 print:hidden">যেকোনো মেম্বারের সারিতে ক্লিক করলে বিস্তারিত হিসাব দেখাবে।</p>
          </Card>

          {member && <MemberDetail m={member} rate={r.mealRate} onClose={() => setSelected(null)} />}
        </>
      )}
    </>
  );
}

function MemberDetail({ m, rate, onClose }: { m: MemberReport; rate: number; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const line = (label: string, value: string, strong = false) => (
    <div className={`flex justify-between py-2 ${strong ? "font-bold text-slate-900" : "text-slate-600"}`}>
      <span>{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  );
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/40 p-4 print:hidden" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">{m.name}</h3>
            <p className="text-sm text-slate-500">মাসিক বিস্তারিত হিসাব</p>
          </div>
          <button onClick={onClose} className="text-xl text-slate-400 hover:text-slate-700" aria-label="বন্ধ">×</button>
        </div>
        <div className="divide-y divide-slate-100 text-sm">
          {line(`সকালের মিল: ${toBn(m.breakfasts)} × ০.৫`, formatNum(m.breakfasts * 0.5))}
          {line(`দুপুরের মিল: ${toBn(m.lunches)} × ১`, formatNum(m.lunches))}
          {line(`রাতের মিল: ${toBn(m.dinners)} × ১`, formatNum(m.dinners))}
          {line("মোট মিল", formatNum(m.totalMeals), true)}
          {line(`মিল খরচ (${formatNum(m.totalMeals)} × ${formatTaka(rate)})`, formatTaka(m.mealCost))}
          {line("কমন বিলের ভাগ", formatTaka(m.commonBillShare))}
          {line("মোট খরচ", formatTaka(m.totalCost), true)}
          {line("মোট জমা", formatTaka(m.deposit))}
        </div>
        <div className={`mt-4 rounded-xl p-4 text-center ${m.balance >= 0 ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`}>
          <div className="text-sm">{m.balance >= 0 ? "মাস শেষে সে পাবে" : "মাস শেষে তাকে আরও দিতে হবে"}</div>
          <div className="text-3xl font-bold">{formatTaka(Math.abs(m.balance))}</div>
        </div>
      </div>
    </div>
  );
}
