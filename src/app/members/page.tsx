"use client";

import { useState } from "react";
import { api, type Member } from "@/lib/client";
import { useData } from "@/lib/useData";
import { Card, Empty, PageHeader, btnCls, btnGhostCls, inputCls, tdCls, thCls } from "@/components/ui";
import { toBn } from "@/lib/constants";

export default function MembersPage() {
  const { data: members, reload } = useData<Member[]>("/api/members");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<{ id: number; name: string; phone: string } | null>(null);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api("/api/members", { method: "POST", json: { name, phone } });
      setName("");
      setPhone("");
      reload();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function update(id: number, patch: Partial<{ name: string; phone: string; active: boolean }>) {
    try {
      await api(`/api/members/${id}`, { method: "PATCH", json: patch });
      setEditing(null);
      reload();
    } catch (err) {
      alert((err as Error).message);
    }
  }

  async function remove(m: Member) {
    if (!confirm(`"${m.name}" কে মুছে ফেলবেন? তার সব মিল ও জমার হিসাবও মুছে যাবে। শুধু বাদ দিতে চাইলে "নিষ্ক্রিয়" করুন।`)) return;
    await api(`/api/members/${m.id}`, { method: "DELETE" });
    reload();
  }

  const activeCount = members?.filter((m) => m.active).length ?? 0;

  return (
    <>
      <PageHeader
        title="মেম্বার"
        subtitle={`মোট ${toBn(members?.length ?? 0)} জন, সক্রিয় ${toBn(activeCount)} জন`}
        withMonth={false}
      />
      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card title="নতুন মেম্বার যোগ করুন" className="h-fit">
          <form onSubmit={add} className="space-y-3">
            <div>
              <label className="mb-1 block text-sm text-slate-600">নাম *</label>
              <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="যেমন: রহিম" />
            </div>
            <div>
              <label className="mb-1 block text-sm text-slate-600">মোবাইল</label>
              <input className={inputCls} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="01XXXXXXXXX" />
            </div>
            {error && <p className="text-sm text-rose-600">{error}</p>}
            <button className={`${btnCls} w-full`}>+ মেম্বার যোগ করুন</button>
          </form>
        </Card>

        <Card title="মেম্বার তালিকা">
          {!members ? (
            <p className="text-sm text-slate-500">লোড হচ্ছে…</p>
          ) : members.length === 0 ? (
            <Empty>এখনো কোনো মেম্বার নেই। বাম পাশের ফর্ম থেকে যোগ করুন।</Empty>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-slate-200">
                  <tr>
                    <th className={thCls}>#</th>
                    <th className={thCls}>নাম</th>
                    <th className={thCls}>মোবাইল</th>
                    <th className={thCls}>অবস্থা</th>
                    <th className={`${thCls} text-right`}>অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {members.map((m, i) => (
                    <tr key={m.id} className={m.active ? "" : "opacity-60"}>
                      <td className={tdCls}>{toBn(i + 1)}</td>
                      {editing?.id === m.id ? (
                        <>
                          <td className={tdCls}>
                            <input className={inputCls} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
                          </td>
                          <td className={tdCls}>
                            <input className={inputCls} value={editing.phone} onChange={(e) => setEditing({ ...editing, phone: e.target.value })} />
                          </td>
                        </>
                      ) : (
                        <>
                          <td className={`${tdCls} font-medium text-slate-900`}>{m.name}</td>
                          <td className={tdCls}>{m.phone || "—"}</td>
                        </>
                      )}
                      <td className={tdCls}>
                        <button
                          onClick={() => update(m.id, { active: !m.active })}
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            m.active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"
                          }`}
                          title="ক্লিক করে পরিবর্তন করুন"
                        >
                          {m.active ? "সক্রিয়" : "নিষ্ক্রিয়"}
                        </button>
                      </td>
                      <td className={`${tdCls} whitespace-nowrap text-right`}>
                        {editing?.id === m.id ? (
                          <div className="flex justify-end gap-2">
                            <button className={btnCls} onClick={() => update(m.id, { name: editing.name, phone: editing.phone })}>সেভ</button>
                            <button className={btnGhostCls} onClick={() => setEditing(null)}>বাতিল</button>
                          </div>
                        ) : (
                          <div className="flex justify-end gap-2">
                            <button className={btnGhostCls} onClick={() => setEditing({ id: m.id, name: m.name, phone: m.phone ?? "" })}>এডিট</button>
                            <button className={`${btnGhostCls} text-rose-600`} onClick={() => remove(m)}>মুছুন</button>
                          </div>
                        )}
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
