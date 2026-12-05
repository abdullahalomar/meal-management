"use client";

import { useState } from "react";
import { api, type Member } from "@/lib/client";
import { useData } from "@/lib/useData";
import { useMonth } from "@/components/MonthProvider";
import { Card, Empty, PageHeader, Stat, btnCls, inputCls, tdCls, thCls } from "@/components/ui";
import { monthRange, today } from "@/lib/constants";
import { useLang } from "@/components/LangProvider";
import type { MonthReport } from "@/lib/report";

type Bazar = { id: number; date: string; amount: number; description: string | null; member_id: number | null; member_name: string | null };

export default function BazarPage() {
  const { month } = useMonth();
  const { tr, digits, formatNum, formatTaka } = useLang();
  const { data: members } = useData<Member[]>("/api/members");
  const { data: items, reload } = useData<Bazar[]>(`/api/bazar?month=${month}`);
  const { data: report, reload: reloadReport } = useData<MonthReport>(`/api/report?month=${month}`);
  const [form, setForm] = useState({ date: "", amount: "", description: "", member_id: "" });
  const [error, setError] = useState("");

  const defaultDate = today().startsWith(month) ? today() : monthRange(month).start;

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api("/api/bazar", {
        method: "POST",
        json: {
          date: form.date || defaultDate,
          amount: Number(form.amount),
          description: form.description,
          member_id: form.member_id ? Number(form.member_id) : null,
        },
      });
      setForm({ ...form, amount: "", description: "" });
      reload();
      reloadReport();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function remove(b: Bazar) {
    if (!confirm(tr(`Delete the ${formatTaka(b.amount)} bazar entry?`, `${formatTaka(b.amount)} এর বাজার এন্ট্রি মুছবেন?`))) return;
    await api(`/api/bazar/${b.id}`, { method: "DELETE" });
    reload();
    reloadReport();
  }

  return (
    <>
      <PageHeader title={tr("Bazar costs", "বাজার খরচ")} subtitle={tr("Grocery shopping for meals — the meal rate is calculated from this", "মিলের জন্য যে বাজার করা হয় — এখান থেকেই মিল রেট বের হয়")} />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat label={tr("Total bazar cost", "মোট বাজার খরচ")} value={formatTaka(report?.totalBazar ?? 0)} tone="amber" />
        <Stat label={tr("Total meals", "মোট মিল")} value={formatNum(report?.totalMeals ?? 0)} />
        <Stat label={tr("Meal rate", "মিল রেট")} value={formatTaka(report?.mealRate ?? 0)} hint={tr("Total bazar ÷ total meals", "মোট বাজার ÷ মোট মিল")} tone="emerald" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card title={tr("Add bazar cost", "বাজার যোগ করুন")} className="h-fit">
          <form onSubmit={add} className="space-y-3">
            <div>
              <label className="mb-1 block text-sm text-slate-600">{tr("Date", "তারিখ")} *</label>
              <input type="date" className={inputCls} value={form.date || defaultDate} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            <div>
              <label className="mb-1 block text-sm text-slate-600">{tr("Amount", "টাকা")} *</label>
              <input type="number" min="0" step="any" className={inputCls} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder={tr("e.g. 850", "যেমন: 850")} />
            </div>
            <div>
              <label className="mb-1 block text-sm text-slate-600">{tr("Description", "বিবরণ")}</label>
              <input className={inputCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder={tr("Rice, lentils, fish…", "চাল, ডাল, মাছ…")} />
            </div>
            <div>
              <label className="mb-1 block text-sm text-slate-600">{tr("Bought by", "বাজার করেছে")}</label>
              <select className={inputCls} value={form.member_id} onChange={(e) => setForm({ ...form, member_id: e.target.value })}>
                <option value="">—</option>
                {members?.filter((m) => m.active).map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
            </div>
            {error && <p className="text-sm text-rose-600">{error}</p>}
            <button className={`${btnCls} w-full`}>+ {tr("Add bazar cost", "বাজার যোগ করুন")}</button>
          </form>
        </Card>

        <Card title={tr("Bazar list", "বাজারের তালিকা")}>
          {!items ? (
            <p className="text-sm text-slate-500">{tr("Loading…", "লোড হচ্ছে…")}</p>
          ) : items.length === 0 ? (
            <Empty>{tr("No bazar entries this month yet.", "এই মাসে এখনো কোনো বাজার এন্ট্রি নেই।")}</Empty>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-slate-200">
                  <tr>
                    <th className={thCls}>{tr("Date", "তারিখ")}</th>
                    <th className={thCls}>{tr("Description", "বিবরণ")}</th>
                    <th className={thCls}>{tr("Bought by", "বাজার করেছে")}</th>
                    <th className={`${thCls} text-right`}>{tr("Amount", "টাকা")}</th>
                    <th className={thCls}></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((b) => (
                    <tr key={b.id}>
                      <td className={`${tdCls} whitespace-nowrap`}>{digits(b.date.split("-").reverse().join("/"))}</td>
                      <td className={tdCls}>{b.description || "—"}</td>
                      <td className={tdCls}>{b.member_name || "—"}</td>
                      <td className={`${tdCls} text-right font-semibold tabular-nums text-amber-700`}>{formatTaka(b.amount)}</td>
                      <td className={`${tdCls} text-right`}>
                        <button className="text-xs text-rose-600 hover:underline" onClick={() => remove(b)}>{tr("Delete", "মুছুন")}</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
