import type { Member } from "@/lib/client";

export function LoginMethod({ m }: { m: Member }) {
  if (!m.user_id) return <span className="text-xs text-slate-400">অ্যাকাউন্ট নেই</span>;
  return (
    <span className="flex flex-wrap gap-1">
      {m.has_password ? <span className="whitespace-nowrap rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">📱 ফোন</span> : null}
      {m.has_google ? <span className="whitespace-nowrap rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">Google</span> : null}
    </span>
  );
}

export function RoleBadge({ m }: { m: Member }) {
  if (m.status === "pending") return <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">অপেক্ষমাণ</span>;
  if (m.role === "admin") return <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-medium text-violet-700">অ্যাডমিন</span>;
  return m.active ? (
    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">সক্রিয়</span>
  ) : (
    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-500">নিষ্ক্রিয়</span>
  );
}
