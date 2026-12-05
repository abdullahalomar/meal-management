import { formatTaka } from "@/lib/constants";

export function BalanceBadge({ balance }: { balance: number }) {
  if (Math.abs(balance) < 0.01)
    return <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">হিসাব সমান</span>;
  return balance > 0 ? (
    <span className="whitespace-nowrap rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
      পাবে {formatTaka(balance)}
    </span>
  ) : (
    <span className="whitespace-nowrap rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
      দিতে হবে {formatTaka(-balance)}
    </span>
  );
}
