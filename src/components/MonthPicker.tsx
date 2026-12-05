"use client";

import { useMonth } from "./MonthProvider";
import { useLang } from "./LangProvider";

function shift(month: string, delta: number) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function MonthPicker() {
  const { month, setMonth } = useMonth();
  const { tr, monthLabel } = useLang();
  return (
    <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
      <button
        onClick={() => setMonth(shift(month, -1))}
        className="rounded-lg px-2.5 py-1.5 text-slate-500 hover:bg-slate-100"
        aria-label={tr("Previous month", "আগের মাস")}
      >
        ‹
      </button>
      <label className="relative cursor-pointer px-2 text-sm font-semibold text-slate-800">
        {monthLabel(month)}
        <input
          type="month"
          value={month}
          onChange={(e) => e.target.value && setMonth(e.target.value)}
          className="absolute inset-0 cursor-pointer opacity-0"
        />
      </label>
      <button
        onClick={() => setMonth(shift(month, 1))}
        className="rounded-lg px-2.5 py-1.5 text-slate-500 hover:bg-slate-100"
        aria-label={tr("Next month", "পরের মাস")}
      >
        ›
      </button>
    </div>
  );
}

export { shift as shiftMonth };
