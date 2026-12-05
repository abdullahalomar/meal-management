"use client";

import Link from "next/link";
import { type Member } from "@/lib/client";
import { useData } from "@/lib/useData";
import { useMe } from "@/components/Shell";
import { LoginMethod, RoleBadge } from "@/components/MemberBadges";
import { Card, Empty, PageHeader, btnGhostCls, tdCls, thCls } from "@/components/ui";
import { toBn } from "@/lib/constants";

export default function MembersPage() {
  const me = useMe();
  const { data } = useData<Member[]>("/api/members");
  const members = data?.filter((m) => m.status !== "pending");
  const activeCount = members?.filter((m) => m.active).length ?? 0;

  return (
    <>
      <PageHeader title="মেম্বার" subtitle={`মোট ${toBn(members?.length ?? 0)} জন, সক্রিয় ${toBn(activeCount)} জন`} withMonth={false}>
        {me?.role === "admin" && (
          <Link href="/admin" className={btnGhostCls}>🛡 মেম্বার ম্যানেজ করুন</Link>
        )}
      </PageHeader>

      <Card title="মেম্বার তালিকা">
        {!members ? (
          <p className="text-sm text-slate-500">লোড হচ্ছে…</p>
        ) : members.length === 0 ? (
          <Empty>এখনো কোনো মেম্বার নেই।</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-slate-200">
                <tr>
                  <th className={thCls}>#</th>
                  <th className={thCls}>নাম</th>
                  <th className={thCls}>মোবাইল</th>
                  <th className={thCls}>লগইন</th>
                  <th className={thCls}>অবস্থা</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {members.map((m, i) => (
                  <tr key={m.id} className={m.active ? "" : "opacity-60"}>
                    <td className={tdCls}>{toBn(i + 1)}</td>
                    <td className={`${tdCls} font-medium text-slate-900`}>
                      {m.name}
                      {m.id === me?.member_id && <span className="ml-1.5 text-xs text-emerald-600">(আপনি)</span>}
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
        <p className="mt-3 text-xs text-slate-500">নতুন মেম্বার নিজে অ্যাকাউন্ট খুলে যোগ হবে। নাম বদলানো বা মুছে ফেলা শুধু অ্যাডমিন পারবেন।</p>
      </Card>
    </>
  );
}
