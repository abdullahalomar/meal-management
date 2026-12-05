"use client";

import Link from "next/link";
import { type Member } from "@/lib/client";
import { useData } from "@/lib/useData";
import { useMe } from "@/components/Shell";
import { LoginMethod, RoleBadge } from "@/components/MemberBadges";
import { Card, Empty, PageHeader, btnGhostCls, tdCls, thCls } from "@/components/ui";
import { useLang } from "@/components/LangProvider";

export default function MembersPage() {
  const me = useMe();
  const { tr, digits } = useLang();
  const { data } = useData<Member[]>("/api/members");
  const members = data?.filter((m) => m.status !== "pending");
  const activeCount = members?.filter((m) => m.active).length ?? 0;

  return (
    <>
      <PageHeader title={tr("Members", "মেম্বার")} subtitle={tr(`${digits(members?.length ?? 0)} total, ${digits(activeCount)} active`, `মোট ${digits(members?.length ?? 0)} জন, সক্রিয় ${digits(activeCount)} জন`)} withMonth={false}>
        {me?.role === "admin" && (
          <Link href="/admin" className={btnGhostCls}>🛡 {tr("Manage members", "মেম্বার ম্যানেজ করুন")}</Link>
        )}
      </PageHeader>

      <Card title={tr("Member list", "মেম্বার তালিকা")}>
        {!members ? (
          <p className="text-sm text-slate-500">{tr("Loading…", "লোড হচ্ছে…")}</p>
        ) : members.length === 0 ? (
          <Empty>{tr("No members yet.", "এখনো কোনো মেম্বার নেই।")}</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-slate-200">
                <tr>
                  <th className={thCls}>#</th>
                  <th className={thCls}>{tr("Name", "নাম")}</th>
                  <th className={thCls}>{tr("Mobile", "মোবাইল")}</th>
                  <th className={thCls}>{tr("Login", "লগইন")}</th>
                  <th className={thCls}>{tr("Status", "অবস্থা")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {members.map((m, i) => (
                  <tr key={m.id} className={m.active ? "" : "opacity-60"}>
                    <td className={tdCls}>{digits(i + 1)}</td>
                    <td className={`${tdCls} font-medium text-slate-900`}>
                      {m.name}
                      {m.id === me?.member_id && <span className="ml-1.5 text-xs text-emerald-600">({tr("you", "আপনি")})</span>}
                    </td>
                    <td className={tdCls}>{m.phone || "—"}</td>
                    <td className={tdCls}><LoginMethod m={m} /></td>
                    <td className={tdCls}><RoleBadge m={m} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs text-slate-500">{tr("New members join by creating their own account. Only admins can rename or delete members.", "নতুন মেম্বার নিজে অ্যাকাউন্ট খুলে যোগ হবে। নাম বদলানো বা মুছে ফেলা শুধু অ্যাডমিন পারবেন।")}</p>
      </Card>
    </>
  );
}
