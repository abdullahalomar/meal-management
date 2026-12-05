"use client";

import { useState } from "react";
import { api, type Member } from "@/lib/client";
import { useData } from "@/lib/useData";
import { useMonth } from "@/components/MonthProvider";
import { Card, Empty, PageHeader, Stat, btnCls, inputCls, tdCls, thCls } from "@/components/ui";
import { monthRange, today } from "@/lib/constants";
import { useLang } from "@/components/LangProvider";

type Deposit = { id: number; member_id: number; member_name: string; date: string; amount: number; note: string | null };

export default function DepositsPage() {
  const { month } = useMonth();
  const { tr, digits, formatTaka } = useLang();
  const { data: members } = useData<Member[]>("/api/members");
  const { data: deposits, reload } = useData<Deposit[]>(`/api/deposits?month=${month}`);
  const [form, setForm] = useState({ member_id: "", date: "", amount: "", note: "" });
  const [error, setError] = useState("");

  // Default the date to today if it's within the selected month, else the 1st
  const defaultDate = today().startsWith(month) ? today() : monthRange(month).start;

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api("/api/deposits", {
        method: "POST",
        json: { member_id: Number(form.member_id), date: form.date || defaultDate, amount: Number(form.amount), note: form.note },
      });
      setForm({ ...form, amount: "", note: "" });
      reload();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function remove(d: Deposit) {
    if (!confirm(tr(`Delete ${d.member_name}'s deposit of ${formatTaka(d.amount)}?`, `${d.member_name} এর ${formatTaka(d.amount)} জমা মুছবেন?`))) return;
    await api(`/api/deposits/${d.id}`, { method: "DELETE" });
    reload();
  }

  const total = deposits?.reduce((s, d) => s + d.amount, 0) ?? 0;
  const perMember = new Map<string, number>();
  for (const d of deposits ?? []) perMember.set(d.member_name, (perMember.get(d.member_name) ?? 0) + d.amount);

  return (
    <>
      <PageHeader title={tr("Deposits", "জমা টাকা")} subtitle={tr("How much each member has paid in", "কোন মেম্বার কত টাকা জমা দিলো")} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <Stat label={tr("Total deposits this month", "এই মাসে মোট জমা")} value={formatTaka(total)} tone="emerald" />
        <Stat label={tr("Entries", "মোট এন্ট্রি")} value={digits(deposits?.length ?? 0)} />
      </div>
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <div className="space-y-6">
          <Card title={tr("Add deposit", "জমা যোগ করুন")}>
            <form onSubmit={add} className="space-y-3">
              <div>
                <label className="mb-1 block text-sm text-slate-600">{tr("Member", "মেম্বার")} *</label>
                <select className={inputCls} value={form.member_id} onChange={(e) => setForm({ ...form, member_id: e.target.value })}>
                  <option value="">{tr("— Select —", "— সিলেক্ট করুন —")}</option>
                  {members?.filter((m) => m.active).map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm text-slate-600">{tr("Date", "তারিখ")} *</label>
                <input type="date" className={inputCls} value={form.date || defaultDate} onChange={(e) => setForm({ ...form, date: e.target.value })} />
              </div>
              <div>
                <label className="mb-1 block text-sm text-slate-600">{tr("Amount", "টাকা")} *</label>
                <input type="number" min="0" step="any" className={inputCls} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder={tr("e.g. 2000", "যেমন: 2000")} />
              </div>
              <div>
                <label className="mb-1 block text-sm text-slate-600">{tr("Note", "নোট")}</label>
                <input className={inputCls} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder={tr("Optional", "ঐচ্ছিক")} />
              </div>
              {error && <p className="text-sm text-rose-600">{error}</p>}
              <button className={`${btnCls} w-full`}>+ {tr("Add deposit", "জমা যোগ করুন")}</button>
            </form>
          </Card>
          {perMember.size > 0 && (
            <Card title={tr("Deposits by member", "মেম্বার অনুযায়ী জমা")}>
              <ul className="divide-y divide-slate-100 text-sm">
                {[...perMember].map(([name, amt]) => (
                  <li key={name} className="flex justify-between py-2">
                    <span>{name}</span>
                    <span className="font-semibold tabular-nums">{formatTaka(amt)}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        <Card title={tr("Deposit list", "জমার তালিকা")}>
          {!deposits ? (
            <p className="text-sm text-slate-500">{tr("Loading…", "লোড হচ্ছে…")}</p>
          ) : deposits.length === 0 ? (
            <Empty>{tr("No deposits this month yet.", "এই মাসে এখনো কোনো জমা নেই।")}</Empty>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-slate-200">
                  <tr>
                    <th className={thCls}>{tr("Date", "তারিখ")}</th>
                    <th className={thCls}>{tr("Member", "মেম্বার")}</th>
                    <th className={thCls}>{tr("Note", "নোট")}</th>
                    <th className={`${thCls} text-right`}>{tr("Amount", "টাকা")}</th>
                    <th className={thCls}></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {deposits.map((d) => (
                    <tr key={d.id}>
                      <td className={`${tdCls} whitespace-nowrap`}>{digits(d.date.split("-").reverse().join("/"))}</td>
                      <td className={`${tdCls} font-medium text-slate-900`}>{d.member_name}</td>
                      <td className={`${tdCls} text-slate-500`}>{d.note || "—"}</td>
                      <td className={`${tdCls} text-right font-semibold tabular-nums text-emerald-700`}>{formatTaka(d.amount)}</td>
                      <td className={`${tdCls} text-right`}>
                        <button className="text-xs text-rose-600 hover:underline" onClick={() => remove(d)}>{tr("Delete", "মুছুন")}</button>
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
