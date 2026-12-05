"use client";

import { useState } from "react";
import { api } from "@/lib/client";
import { useData } from "@/lib/useData";
import { useMonth } from "@/components/MonthProvider";
import { shiftMonth } from "@/components/MonthPicker";
import { Card, Empty, PageHeader, Stat, btnCls, btnGhostCls, inputCls, tdCls, thCls } from "@/components/ui";
import { DEFAULT_BILL_NAMES } from "@/lib/constants";
import { useLang } from "@/components/LangProvider";
import type { MonthReport } from "@/lib/report";

type Bill = { id: number; month: string; name: string; amount: number };

export default function BillsPage() {
  const { month } = useMonth();
  const { lang, tr, digits, formatTaka, monthLabel } = useLang();
  const billNames = DEFAULT_BILL_NAMES[lang];
  const { data: bills, reload } = useData<Bill[]>(`/api/bills?month=${month}`);
  const { data: report, reload: reloadReport } = useData<MonthReport>(`/api/report?month=${month}`);
  const [form, setForm] = useState({ name: "", amount: "" });
  const [editing, setEditing] = useState<{ id: number; name: string; amount: string } | null>(null);
  const [error, setError] = useState("");

  const refresh = () => {
    reload();
    reloadReport();
  };

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api("/api/bills", { method: "POST", json: { month, name: form.name, amount: Number(form.amount) } });
      setForm({ name: "", amount: "" });
      refresh();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function copyPrevious() {
    const prev = shiftMonth(month, -1);
    try {
      await api("/api/bills", { method: "POST", json: { month, copyFrom: prev } });
      refresh();
    } catch (err) {
      alert((err as Error).message);
    }
  }

  async function saveEdit() {
    if (!editing) return;
    try {
      await api(`/api/bills/${editing.id}`, { method: "PATCH", json: { name: editing.name, amount: Number(editing.amount) } });
      setEditing(null);
      refresh();
    } catch (err) {
      alert((err as Error).message);
    }
  }

  async function remove(b: Bill) {
    if (!confirm(tr(`Delete the "${b.name}" bill?`, `"${b.name}" বিলটি মুছবেন?`))) return;
    await api(`/api/bills/${b.id}`, { method: "DELETE" });
    refresh();
  }

  const total = bills?.reduce((s, b) => s + b.amount, 0) ?? 0;

  return (
    <>
      <PageHeader title={tr("Shared bills", "কমন বিল")} subtitle={tr("Rent, helping hand, garbage, electricity — split equally among all active members", "বাসা ভাড়া, হেল্পিং হ্যান্ড, ময়লা, বিদ্যুৎ — সব সক্রিয় মেম্বারের মধ্যে সমান ভাগ হবে")} />
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat label={tr("Total shared bills", "মোট কমন বিল")} value={formatTaka(total)} tone="sky" />
        <Stat label={tr("Split between", "ভাগ হবে")} value={tr(`${digits(report?.billSharingMembers ?? 0)} people`, `${digits(report?.billSharingMembers ?? 0)} জনে`)} hint={tr("Active members", "সক্রিয় মেম্বার")} />
        <Stat label={tr("Shared bills per person", "জনপ্রতি কমন বিল")} value={formatTaka(report?.commonBillPerMember ?? 0)} tone="emerald" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card title={tr("Add bill", "বিল যোগ করুন")} className="h-fit">
          <form onSubmit={add} className="space-y-3">
            <div>
              <label className="mb-1 block text-sm text-slate-600">{tr("Bill name", "বিলের নাম")} *</label>
              <input className={inputCls} list="bill-names" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={tr("e.g. House rent", "যেমন: বাসা ভাড়া")} />
              <datalist id="bill-names">
                {billNames.map((n) => <option key={n} value={n} />)}
              </datalist>
              <div className="mt-2 flex flex-wrap gap-1">
                {billNames.map((n) => (
                  <button type="button" key={n} onClick={() => setForm({ ...form, name: n })} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600 hover:bg-emerald-50 hover:text-emerald-700">
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="mb-1 block text-sm text-slate-600">{tr("Amount (total)", "টাকা (মোট)")} *</label>
              <input type="number" min="0" step="any" className={inputCls} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder={tr("e.g. 15000", "যেমন: 15000")} />
            </div>
            {error && <p className="text-sm text-rose-600">{error}</p>}
            <button className={`${btnCls} w-full`}>+ {tr("Add bill", "বিল যোগ করুন")}</button>
          </form>
        </Card>

        <Card
          title={tr(`Shared bills for ${monthLabel(month)}`, `${monthLabel(month)} এর কমন বিল`)}
          action={
            <button className={btnGhostCls} onClick={copyPrevious} title={tr("Copies last month's fixed bills into this month", "আগের মাসের ফিক্সড বিলগুলো এই মাসে কপি হবে")}>
              ⧉ {tr("Copy from last month", "আগের মাস থেকে কপি")}
            </button>
          }
        >
          {!bills ? (
            <p className="text-sm text-slate-500">{tr("Loading…", "লোড হচ্ছে…")}</p>
          ) : bills.length === 0 ? (
            <Empty>{tr("No shared bills this month. Add a bill or copy last month's.", "এই মাসে কোনো কমন বিল নেই। বিল যোগ করুন অথবা আগের মাস থেকে কপি করুন।")}</Empty>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-slate-200">
                  <tr>
                    <th className={thCls}>{tr("Bill", "বিল")}</th>
                    <th className={`${thCls} text-right`}>{tr("Total", "মোট টাকা")}</th>
                    <th className={`${thCls} text-right`}>{tr("Per person", "জনপ্রতি")}</th>
                    <th className={thCls}></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bills.map((b) =>
                    editing?.id === b.id ? (
                      <tr key={b.id}>
                        <td className={tdCls}><input className={inputCls} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></td>
                        <td className={tdCls}><input type="number" className={`${inputCls} text-right`} value={editing.amount} onChange={(e) => setEditing({ ...editing, amount: e.target.value })} /></td>
                        <td className={tdCls}></td>
                        <td className={`${tdCls} whitespace-nowrap text-right`}>
                          <button className={btnCls} onClick={saveEdit}>{tr("Save", "সেভ")}</button>{" "}
                          <button className={btnGhostCls} onClick={() => setEditing(null)}>{tr("Cancel", "বাতিল")}</button>
                        </td>
                      </tr>
                    ) : (
                      <tr key={b.id}>
                        <td className={`${tdCls} font-medium text-slate-900`}>{b.name}</td>
                        <td className={`${tdCls} text-right font-semibold tabular-nums`}>{formatTaka(b.amount)}</td>
                        <td className={`${tdCls} text-right tabular-nums text-slate-500`}>
                          {report?.billSharingMembers ? formatTaka(Math.round((b.amount / report.billSharingMembers) * 100) / 100) : "—"}
                        </td>
                        <td className={`${tdCls} whitespace-nowrap text-right`}>
                          <button className="mr-3 text-xs text-slate-600 hover:underline" onClick={() => setEditing({ id: b.id, name: b.name, amount: String(b.amount) })}>{tr("Edit", "এডিট")}</button>
                          <button className="text-xs text-rose-600 hover:underline" onClick={() => remove(b)}>{tr("Delete", "মুছুন")}</button>
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
                <tfoot className="border-t-2 border-slate-200">
                  <tr>
                    <td className={`${tdCls} font-bold`}>{tr("Total", "মোট")}</td>
                    <td className={`${tdCls} text-right font-bold tabular-nums text-sky-700`}>{formatTaka(total)}</td>
                    <td className={`${tdCls} text-right font-bold tabular-nums`}>{formatTaka(report?.commonBillPerMember ?? 0)}</td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
