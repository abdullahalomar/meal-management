"use client";

import { useEffect, useMemo, useState } from "react";
import { api, type Member } from "@/lib/client";
import { useData } from "@/lib/useData";
import { Card, Empty, PageHeader, btnCls, btnGhostCls, tdCls, thCls } from "@/components/ui";
import { MEAL_WEIGHT, formatNum, monthLabel, monthRange, toBn, today } from "@/lib/constants";

type MealRow = { member_id: number; date: string; breakfast: number; lunch: number; dinner: number };
type Slot = "breakfast" | "lunch" | "dinner";
type DayState = Record<number, Record<Slot, boolean>>;

const SLOTS: { key: Slot; label: string; weight: number }[] = [
  { key: "breakfast", label: "সকাল", weight: MEAL_WEIGHT.breakfast },
  { key: "lunch", label: "দুপুর", weight: MEAL_WEIGHT.lunch },
  { key: "dinner", label: "রাত", weight: MEAL_WEIGHT.dinner },
];

const weightOf = (r: { breakfast: number | boolean; lunch: number | boolean; dinner: number | boolean }) =>
  Number(r.breakfast) * MEAL_WEIGHT.breakfast + Number(r.lunch) * MEAL_WEIGHT.lunch + Number(r.dinner) * MEAL_WEIGHT.dinner;

function shiftDate(date: string, delta: number) {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(y, m - 1, d + delta);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
}

export default function MealsPage() {
  const [date, setDate] = useState(today);
  const month = date.slice(0, 7);
  const { data: members } = useData<Member[]>("/api/members");
  const { data: dayRows } = useData<MealRow[]>(`/api/meals?date=${date}`);
  const { data: monthRows, reload: reloadMonth } = useData<MealRow[]>(`/api/meals?month=${month}`);
  const [state, setState] = useState<DayState>({});
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!dayRows) return;
    const s: DayState = {};
    for (const r of dayRows) s[r.member_id] = { breakfast: !!r.breakfast, lunch: !!r.lunch, dinner: !!r.dinner };
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sync form with loaded day
    setState(s);
    setDirty(false);
  }, [dayRows]);

  // Active members, plus inactive ones that already have entries this day
  const rows = useMemo(
    () => (members ?? []).filter((m) => m.active || state[m.id]),
    [members, state]
  );

  const get = (id: number, slot: Slot) => state[id]?.[slot] ?? false;

  function toggle(id: number, slot: Slot, value: boolean) {
    setState((s) => ({
      ...s,
      [id]: { ...(s[id] ?? { breakfast: false, lunch: false, dinner: false }), [slot]: value },
    }));
    setDirty(true);
    setMsg("");
  }

  function setColumn(slot: Slot, value: boolean) {
    for (const m of rows) toggle(m.id, slot, value);
  }

  async function save() {
    setSaving(true);
    try {
      await api("/api/meals", {
        method: "PUT",
        json: {
          date,
          entries: rows.map((m) => ({
            member_id: m.id,
            breakfast: get(m.id, "breakfast"),
            lunch: get(m.id, "lunch"),
            dinner: get(m.id, "dinner"),
          })),
        },
      });
      setDirty(false);
      setMsg("সেভ হয়েছে ✓");
      reloadMonth();
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  function changeDate(d: string) {
    if (dirty && !confirm("এই দিনের পরিবর্তন সেভ করা হয়নি। তবুও অন্য দিনে যাবেন?")) return;
    setDate(d);
    setMsg("");
  }

  const dayTotal = rows.reduce(
    (s, m) => s + weightOf({ breakfast: get(m.id, "breakfast"), lunch: get(m.id, "lunch"), dinner: get(m.id, "dinner") }),
    0
  );

  // Month grid: member -> day -> weighted meals
  const { days } = monthRange(month);
  const grid = useMemo(() => {
    const g: Record<number, Record<number, number>> = {};
    for (const r of monthRows ?? []) {
      const day = Number(r.date.slice(8));
      (g[r.member_id] ??= {})[day] = weightOf(r);
    }
    return g;
  }, [monthRows]);
  const gridMembers = (members ?? []).filter((m) => m.active || grid[m.id]);

  return (
    <>
      <PageHeader
        title="মিল এন্ট্রি"
        subtitle="সকাল = ০.৫ মিল, দুপুর = ১ মিল, রাত = ১ মিল (দিনে সর্বোচ্চ ২.৫)"
        withMonth={false}
      >
        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          <button className="rounded-lg px-2.5 py-1.5 text-slate-500 hover:bg-slate-100" onClick={() => changeDate(shiftDate(date, -1))} aria-label="আগের দিন">‹</button>
          <input type="date" value={date} onChange={(e) => e.target.value && changeDate(e.target.value)} className="rounded-md px-1 text-sm font-semibold text-slate-800 outline-none" />
          <button className="rounded-lg px-2.5 py-1.5 text-slate-500 hover:bg-slate-100" onClick={() => changeDate(shiftDate(date, 1))} aria-label="পরের দিন">›</button>
        </div>
      </PageHeader>

      <Card
        title={`${toBn(date.split("-").reverse().join("/"))} তারিখের মিল`}
        action={<span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700">মোট {formatNum(dayTotal)} মিল</span>}
      >
        {!members ? (
          <p className="text-sm text-slate-500">লোড হচ্ছে…</p>
        ) : rows.length === 0 ? (
          <Empty>কোনো সক্রিয় মেম্বার নেই। আগে মেম্বার পেজ থেকে মেম্বার যোগ করুন।</Empty>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-slate-200">
                  <tr>
                    <th className={thCls}>মেম্বার</th>
                    {SLOTS.map((s) => (
                      <th key={s.key} className={`${thCls} text-center`}>
                        <div>{s.label} ({formatNum(s.weight)})</div>
                        <div className="mt-1 flex flex-col items-center gap-1 whitespace-nowrap normal-case sm:flex-row sm:justify-center">
                          <button className="rounded bg-slate-100 px-1.5 text-[11px] text-slate-600 hover:bg-emerald-100" onClick={() => setColumn(s.key, true)}>সবাই</button>
                          <button className="rounded bg-slate-100 px-1.5 text-[11px] text-slate-600 hover:bg-rose-100" onClick={() => setColumn(s.key, false)}>কেউ না</button>
                        </div>
                      </th>
                    ))}
                    <th className={`${thCls} text-right`}>মিল</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((m) => {
                    const total = weightOf({ breakfast: get(m.id, "breakfast"), lunch: get(m.id, "lunch"), dinner: get(m.id, "dinner") });
                    return (
                      <tr key={m.id} className="hover:bg-slate-50">
                        <td className={`${tdCls} font-medium text-slate-900`}>{m.name}</td>
                        {SLOTS.map((s) => (
                          <td key={s.key} className={`${tdCls} text-center`}>
                            <input
                              type="checkbox"
                              className="h-5 w-5 cursor-pointer"
                              checked={get(m.id, s.key)}
                              onChange={(e) => toggle(m.id, s.key, e.target.checked)}
                              aria-label={`${m.name} ${s.label}`}
                            />
                          </td>
                        ))}
                        <td className={`${tdCls} text-right font-semibold tabular-nums`}>{formatNum(total)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="mt-4 flex items-center justify-end gap-3">
              {msg && <span className={`text-sm ${msg.includes("✓") ? "text-emerald-600" : "text-rose-600"}`}>{msg}</span>}
              {dirty && <span className="text-sm text-amber-600">সেভ করা হয়নি</span>}
              <button className={btnCls} onClick={save} disabled={saving || !dirty}>
                {saving ? "সেভ হচ্ছে…" : "সেভ করুন"}
              </button>
            </div>
          </>
        )}
      </Card>

      <Card title={`${monthLabel(month)} — দৈনিক মিলের তালিকা`} className="mt-6">
        <p className="mb-3 text-xs text-slate-500">যেকোনো তারিখে ক্লিক করলে সেই দিনের এন্ট্রি খুলবে।</p>
        <div className="overflow-x-auto">
          <table className="border-separate border-spacing-0 text-xs">
            <thead>
              <tr>
                <th className="sticky left-0 z-10 bg-white px-2 py-1 text-left font-semibold text-slate-500">মেম্বার</th>
                {Array.from({ length: days }, (_, i) => {
                  const d = `${month}-${String(i + 1).padStart(2, "0")}`;
                  return (
                    <th key={i}>
                      <button
                        onClick={() => changeDate(d)}
                        className={`h-7 w-8 rounded font-semibold ${d === date ? "bg-emerald-600 text-white" : "text-slate-500 hover:bg-slate-100"}`}
                      >
                        {toBn(i + 1)}
                      </button>
                    </th>
                  );
                })}
                <th className="px-2 font-semibold text-slate-700">মোট</th>
              </tr>
            </thead>
            <tbody>
              {gridMembers.map((m) => {
                const row = grid[m.id] ?? {};
                const total = Object.values(row).reduce((a, b) => a + b, 0);
                return (
                  <tr key={m.id}>
                    <td className="sticky left-0 z-10 whitespace-nowrap bg-white px-2 py-1 font-medium text-slate-800">{m.name}</td>
                    {Array.from({ length: days }, (_, i) => {
                      const v = row[i + 1];
                      return (
                        <td key={i} className="p-0.5 text-center">
                          <div className={`grid h-7 w-8 place-items-center rounded tabular-nums ${v ? "bg-emerald-50 text-emerald-700" : "text-slate-300"}`}>
                            {v ? formatNum(v) : "·"}
                          </div>
                        </td>
                      );
                    })}
                    <td className="px-2 text-center font-bold tabular-nums text-slate-900">{formatNum(total)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex justify-end">
          <button className={btnGhostCls} onClick={() => changeDate(today())}>আজকের দিনে যান</button>
        </div>
      </Card>
    </>
  );
}
