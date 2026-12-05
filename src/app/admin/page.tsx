"use client";

import { useState } from "react";
import { api, type Member } from "@/lib/client";
import { useData } from "@/lib/useData";
import { useMe } from "@/components/Shell";
import { LoginMethod, RoleBadge } from "@/components/MemberBadges";
import { Card, Empty, PageHeader, Stat, btnCls, btnGhostCls, inputCls, tdCls, thCls } from "@/components/ui";
import { toBn } from "@/lib/constants";

export default function AdminPage() {
  const me = useMe();
  const { data: members, reload } = useData<Member[]>("/api/members");
  const [editing, setEditing] = useState<{ id: number; name: string } | null>(null);
  const [links, setLinks] = useState<Record<number, string>>({});
  const [form, setForm] = useState({ name: "", phone: "" });
  const [error, setError] = useState("");

  if (me && me.role !== "admin") {
    return <Empty>এই পেজটা শুধু অ্যাডমিনের জন্য।</Empty>;
  }

  const pending = members?.filter((m) => m.status === "pending") ?? [];
  const list = members?.filter((m) => m.status !== "pending") ?? [];
  // Existing members without a login, which a new account can be attached to
  const linkable = list.filter((m) => !m.user_id);

  async function act(fn: () => Promise<unknown>) {
    try {
      await fn();
      reload();
    } catch (err) {
      alert((err as Error).message);
    }
  }

  const account = (m: Member, action: string, extra: object = {}) =>
    act(async () => {
      const res = await api<{ self?: boolean }>(`/api/admin/accounts/${m.user_id}`, { method: "POST", json: { action, ...extra } });
      // full reload so the admin screens disappear for someone who just removed their own admin role
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      if (res.self && action === "remove_admin") window.location.assign("/");
    });

  const rename = () =>
    editing &&
    act(async () => {
      await api(`/api/members/${editing.id}`, { method: "PATCH", json: { name: editing.name } });
      setEditing(null);
    });

  const remove = (m: Member, isReject = false) => {
    const msg = isReject
      ? `"${m.name}" এর অ্যাকাউন্ট বাতিল করবেন?`
      : `"${m.name}" কে মুছে ফেলবেন? তার অ্যাকাউন্ট, সব মিল ও জমার হিসাবও মুছে যাবে। এটা ফেরানো যাবে না।\n\nশুধু হিসাব থেকে বাদ দিতে চাইলে "নিষ্ক্রিয়" করুন।`;
    if (!confirm(msg)) return;
    act(() => api(`/api/members/${m.id}`, { method: "DELETE" }));
  };

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      await api("/api/members", { method: "POST", json: form });
      setForm({ name: "", phone: "" });
      reload();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <>
      <PageHeader title="অ্যাডমিন প্যানেল" subtitle="নতুন অ্যাকাউন্ট অনুমোদন, মেম্বারের নাম বদলানো, অ্যাডমিন বানানো ও মুছে ফেলা" withMonth={false} />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat label="অনুমোদনের অপেক্ষায়" value={toBn(pending.length)} tone={pending.length ? "amber" : "slate"} />
        <Stat label="সক্রিয় মেম্বার" value={toBn(list.filter((m) => m.active).length)} tone="emerald" />
        <Stat label="অ্যাডমিন" value={toBn(list.filter((m) => m.role === "admin").length)} />
      </div>

      {pending.length > 0 && (
        <Card title="নতুন অ্যাকাউন্ট — অনুমোদন দিন" className="mb-6 border-amber-200">
          <div className="space-y-3">
            {pending.map((m) => (
              <div key={m.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 p-3">
                <div className="min-w-40 flex-1">
                  <div className="font-semibold text-slate-900">{m.name}</div>
                  <div className="text-xs text-slate-500">{m.phone || m.email}</div>
                </div>
                <select
                  className={`${inputCls} w-auto`}
                  value={links[m.id] ?? ""}
                  onChange={(e) => setLinks({ ...links, [m.id]: e.target.value })}
                  title="আগে থেকে তালিকায় থাকা মেম্বারের সাথে যুক্ত করলে তার পুরনো হিসাব এই অ্যাকাউন্টে চলে আসবে"
                >
                  <option value="">নতুন মেম্বার হিসেবে যোগ</option>
                  {linkable.map((l) => (
                    <option key={l.id} value={l.id}>পুরনো মেম্বার “{l.name}” এর সাথে যুক্ত</option>
                  ))}
                </select>
                <button className={btnCls} onClick={() => account(m, "approve", { linkMemberId: links[m.id] ? Number(links[m.id]) : null })}>
                  ✓ অনুমোদন
                </button>
                <button className={`${btnGhostCls} text-rose-600`} onClick={() => remove(m, true)}>বাতিল</button>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
        <Card title="সব মেম্বার">
          {!members ? (
            <p className="text-sm text-slate-500">লোড হচ্ছে…</p>
          ) : list.length === 0 ? (
            <Empty>কোনো মেম্বার নেই।</Empty>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="border-b border-slate-200">
                  <tr>
                    <th className={thCls}>নাম</th>
                    <th className={thCls}>যোগাযোগ</th>
                    <th className={thCls}>লগইন</th>
                    <th className={thCls}>অবস্থা</th>
                    <th className={`${thCls} text-right`}>অ্যাকশন</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {list.map((m) => {
                    const isMe = m.id === me?.member_id;
                    return (
                      <tr key={m.id} className={m.active ? "" : "opacity-70"}>
                        <td className={`${tdCls} font-medium text-slate-900`}>
                          {editing?.id === m.id ? (
                            <div className="flex gap-2">
                              <input
                                className={inputCls}
                                value={editing.name}
                                autoFocus
                                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                                onKeyDown={(e) => e.key === "Enter" && rename()}
                              />
                              <button className={btnCls} onClick={rename}>সেভ</button>
                              <button className={btnGhostCls} onClick={() => setEditing(null)}>✕</button>
                            </div>
                          ) : (
                            <>
                              {m.name}
                              {isMe && <span className="ml-1.5 text-xs text-emerald-600">(আপনি)</span>}
                            </>
                          )}
                        </td>
                        <td className={`${tdCls} text-xs text-slate-500`}>{m.phone || m.email || "—"}</td>
                        <td className={tdCls}><LoginMethod m={m} /></td>
                        <td className={tdCls}><RoleBadge m={m} /></td>
                        <td className={`${tdCls} text-right`}>
                          <div className="flex flex-wrap justify-end gap-1.5">
                            <button className={btnGhostCls} onClick={() => setEditing({ id: m.id, name: m.name })}>নাম বদলান</button>
                            <button
                              className={btnGhostCls}
                              onClick={() => act(() => api(`/api/members/${m.id}`, { method: "PATCH", json: { active: !m.active } }))}
                              title="নিষ্ক্রিয় মেম্বার কমন বিলের ভাগে পড়বে না"
                            >
                              {m.active ? "নিষ্ক্রিয় করুন" : "সক্রিয় করুন"}
                            </button>
                            {m.user_id && (m.role === "admin" ? (
                              <button className={btnGhostCls} onClick={() => account(m, "remove_admin")}>অ্যাডমিন বাদ</button>
                            ) : (
                              <button className={btnGhostCls} onClick={() => account(m, "make_admin")}>অ্যাডমিন বানান</button>
                            ))}
                            {!isMe && (
                              <button className={`${btnGhostCls} text-rose-600`} onClick={() => remove(m)}>মুছুন</button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card title="অ্যাকাউন্ট ছাড়া মেম্বার যোগ" className="h-fit">
          <p className="mb-3 text-xs text-slate-500">
            যার নিজের অ্যাকাউন্ট খোলার দরকার নেই, তাকে এখান থেকে যোগ করুন। পরে সে অ্যাকাউন্ট খুললে অনুমোদনের সময় এই মেম্বারের সাথে যুক্ত করে দিতে পারবেন।
          </p>
          <form onSubmit={add} className="space-y-3">
            <input className={inputCls} placeholder="নাম" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input className={inputCls} placeholder="মোবাইল (ঐচ্ছিক)" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            {error && <p className="text-sm text-rose-600">{error}</p>}
            <button className={`${btnCls} w-full`}>+ যোগ করুন</button>
          </form>
        </Card>
      </div>
    </>
  );
}
