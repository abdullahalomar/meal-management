"use client";

import { useState } from "react";
import { api, type Member } from "@/lib/client";
import { useData } from "@/lib/useData";
import { useMe } from "@/components/Shell";
import { LoginMethod, RoleBadge } from "@/components/MemberBadges";
import { Card, Empty, PageHeader, Stat, btnCls, btnGhostCls, inputCls } from "@/components/ui";
import { useLang } from "@/components/LangProvider";

export default function AdminPage() {
  const me = useMe();
  const { tr, digits } = useLang();
  const { data: members, reload } = useData<Member[]>("/api/members");
  const [editing, setEditing] = useState<{ id: number; name: string } | null>(null);
  const [links, setLinks] = useState<Record<number, string>>({});
  const [form, setForm] = useState({ name: "", phone: "" });
  const [error, setError] = useState("");
  const [resetLink, setResetLink] = useState<{ name: string; link: string; copied?: boolean } | null>(null);

  if (me && me.role !== "admin") {
    return <Empty>{tr("This page is for admins only.", "এই পেজটা শুধু অ্যাডমিনের জন্য।")}</Empty>;
  }

  const pending = members?.filter((m) => m.status === "pending") ?? [];
  const list = members?.filter((m) => m.status !== "pending") ?? [];
  // Existing members without a login, which a new account can be attached to
  const linkable = list.filter((m) => !m.user_id);
  const resetRequests = list.filter((m) => m.reset_requested);

  async function act(fn: () => Promise<unknown>) {
    try {
      await fn();
      reload();
    } catch (err) {
      alert((err as Error).message);
    }
  }

  const account = (m: Member, action: string, extra: object = {}) => {
    if (action === "make_admin" && !confirm(tr(`Make "${m.name}" an admin? They will be able to approve, rename and delete members.`, `"${m.name}" কে অ্যাডমিন বানাবেন? সে মেম্বার অনুমোদন, নাম বদলানো ও মুছে ফেলতে পারবে।`))) return;
    if (action === "remove_admin" && !confirm(tr(`Remove admin rights from "${m.name}"?`, `"${m.name}" এর অ্যাডমিন ক্ষমতা সরিয়ে নেবেন?`))) return;
    return act(async () => {
      const res = await api<{ self?: boolean }>(`/api/admin/accounts/${m.user_id}`, { method: "POST", json: { action, ...extra } });
      // full reload so the admin screens disappear for someone who just removed their own admin role
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      if (res.self && action === "remove_admin") window.location.assign("/");
    });
  };

  const makeResetLink = (m: Member) => {
    if (!confirm(tr(
      `Create a password reset link for "${m.name}"? Share it only with them — anyone with the link can set their password for the next 24 hours.`,
      `"${m.name}" এর জন্য পাসওয়ার্ড রিসেট লিংক বানাবেন? লিংকটা শুধু তাকেই দিন — ২৪ ঘণ্টার মধ্যে লিংক থাকা যে কেউ তার পাসওয়ার্ড বদলাতে পারবে।`
    ))) return;
    act(async () => {
      const { link } = await api<{ link: string }>(`/api/admin/accounts/${m.user_id}`, { method: "POST", json: { action: "reset_link" } });
      setResetLink({ name: m.name, link });
    });
  };

  async function copyLink() {
    if (!resetLink) return;
    try {
      await navigator.clipboard.writeText(resetLink.link);
      setResetLink({ ...resetLink, copied: true });
    } catch {
      // clipboard blocked: the link stays selectable in the box
    }
  }

  const rename = () =>
    editing &&
    act(async () => {
      await api(`/api/members/${editing.id}`, { method: "PATCH", json: { name: editing.name } });
      setEditing(null);
    });

  const remove = (m: Member, isReject = false) => {
    const msg = isReject
      ? tr(`Reject the account of "${m.name}"?`, `"${m.name}" এর অ্যাকাউন্ট বাতিল করবেন?`)
      : tr(
          `Delete "${m.name}"? Their account and all their meal and deposit records will be deleted too. This can't be undone.\n\nTo just leave them out of the accounts, choose "Deactivate".`,
          `"${m.name}" কে মুছে ফেলবেন? তার অ্যাকাউন্ট, সব মিল ও জমার হিসাবও মুছে যাবে। এটা ফেরানো যাবে না।\n\nশুধু হিসাব থেকে বাদ দিতে চাইলে "নিষ্ক্রিয়" করুন।`
        );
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

  const smallBtn = `${btnGhostCls} px-2.5 py-1.5 text-xs`;

  return (
    <>
      <PageHeader title={tr("Admin panel", "অ্যাডমিন প্যানেল")} subtitle={tr("Approve new accounts, rename members, make admins and delete members", "নতুন অ্যাকাউন্ট অনুমোদন, মেম্বারের নাম বদলানো, অ্যাডমিন বানানো ও মুছে ফেলা")} withMonth={false} />

      <div className="mb-6 grid grid-cols-3 gap-2 sm:gap-4">
        <Stat label={tr("Awaiting approval", "অনুমোদনের অপেক্ষায়")} value={digits(pending.length)} tone={pending.length ? "amber" : "slate"} />
        <Stat label={tr("Active members", "সক্রিয় মেম্বার")} value={digits(list.filter((m) => m.active).length)} tone="emerald" />
        <Stat label={tr("Admins", "অ্যাডমিন")} value={digits(list.filter((m) => m.role === "admin").length)} tone="sky" />
      </div>

      {pending.length > 0 && (
        <Card title={tr("New accounts — approve", "নতুন অ্যাকাউন্ট — অনুমোদন দিন")} className="mb-6 border-amber-200">
          <div className="space-y-3">
            {pending.map((m) => (
              <div key={m.id} className="flex flex-col gap-3 rounded-xl border border-slate-200 p-3 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-slate-900">{m.name}</div>
                  <div className="truncate text-xs text-slate-500">{m.phone || m.email}</div>
                </div>
                <select
                  className={`${inputCls} sm:w-auto`}
                  value={links[m.id] ?? ""}
                  onChange={(e) => setLinks({ ...links, [m.id]: e.target.value })}
                >
                  <option value="">{tr("Add as a new member", "নতুন মেম্বার হিসেবে যোগ")}</option>
                  {linkable.map((l) => (
                    <option key={l.id} value={l.id}>{tr(`Link to existing member “${l.name}”`, `পুরনো মেম্বার “${l.name}” এর সাথে যুক্ত`)}</option>
                  ))}
                </select>
                <div className="flex gap-2">
                  <button
                    className={`${btnCls} flex-1 sm:flex-none`}
                    onClick={() => account(m, "approve", { linkMemberId: links[m.id] ? Number(links[m.id]) : null })}
                  >
                    ✓ {tr("Approve", "অনুমোদন")}
                  </button>
                  <button className={`${btnGhostCls} flex-1 text-rose-600 sm:flex-none`} onClick={() => remove(m, true)}>{tr("Reject", "বাতিল")}</button>
                </div>
              </div>
            ))}
          </div>
          {linkable.length > 0 && (
            <p className="mt-3 text-xs text-slate-500">{tr("Linking to an existing member brings their earlier meals and deposits into this account.", "পুরনো মেম্বারের সাথে যুক্ত করলে তার আগের মিল ও জমার হিসাব এই অ্যাকাউন্টে চলে আসবে।")}</p>
          )}
        </Card>
      )}

      {resetRequests.length > 0 && (
        <Card title={tr("Password reset requests", "পাসওয়ার্ড রিসেটের অনুরোধ")} className="mb-6 border-amber-200">
          <div className="space-y-3">
            {resetRequests.map((m) => (
              <div key={m.id} className="flex flex-col gap-3 rounded-xl border border-slate-200 p-3 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-slate-900">{m.name}</div>
                  <div className="truncate text-xs text-slate-500">{m.phone || m.email}</div>
                </div>
                <button className={btnCls} onClick={() => makeResetLink(m)}>🔑 {tr("Create reset link", "রিসেট লিংক বানান")}</button>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs text-slate-500">
            {tr(
              "Make sure the request really came from them (call or ask in person), then send them the link.",
              "অনুরোধটা সত্যিই তার কাছ থেকে এসেছে কিনা নিশ্চিত হয়ে নিন (ফোন করে বা সরাসরি জিজ্ঞেস করে), তারপর লিংকটা পাঠান।"
            )}
          </p>
        </Card>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
        <Card title={tr("All members", "সব মেম্বার")}>
          {!members ? (
            <p className="text-sm text-slate-500">{tr("Loading…", "লোড হচ্ছে…")}</p>
          ) : list.length === 0 ? (
            <Empty>{tr("No members.", "কোনো মেম্বার নেই।")}</Empty>
          ) : (
            <ul className="-my-3 divide-y divide-slate-100">
              {list.map((m) => {
                const isMe = m.id === me?.member_id;
                return (
                  <li key={m.id} className={`flex flex-col gap-3 py-3 lg:flex-row lg:items-center ${m.active ? "" : "opacity-70"}`}>
                    <div className="min-w-0 flex-1">
                      {editing?.id === m.id ? (
                        <div className="flex gap-2">
                          <input
                            className={inputCls}
                            value={editing.name}
                            autoFocus
                            onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                            onKeyDown={(e) => e.key === "Enter" && rename()}
                          />
                          <button className={btnCls} onClick={rename}>{tr("Save", "সেভ")}</button>
                          <button className={btnGhostCls} onClick={() => setEditing(null)} aria-label={tr("Cancel", "বাতিল")}>✕</button>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-slate-900">{m.name}</span>
                          {isMe && <span className="text-xs text-emerald-600">({tr("you", "আপনি")})</span>}
                          <RoleBadge m={m} />
                          {m.reset_requested ? (
                            <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                              {tr("Forgot password", "পাসওয়ার্ড ভুলে গেছে")}
                            </span>
                          ) : null}
                        </div>
                      )}
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="truncate">{m.phone || m.email || "—"}</span>
                        <LoginMethod m={m} />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 lg:justify-end">
                      {m.user_id ? (
                        m.role === "admin" ? (
                          <button className={smallBtn} onClick={() => account(m, "remove_admin")}>{tr("Remove admin", "অ্যাডমিন বাদ দিন")}</button>
                        ) : (
                          <button
                            className={`${smallBtn} border-violet-300 text-violet-700 hover:bg-violet-50`}
                            onClick={() => account(m, "make_admin")}
                          >
                            👑 {tr("Make admin", "অ্যাডমিন বানান")}
                          </button>
                        )
                      ) : (
                        <span className="self-center text-[11px] text-slate-400" title={tr("To become an admin they need their own login account", "অ্যাডমিন হতে হলে নিজের লগইন অ্যাকাউন্ট লাগবে")}>
                          {tr("Needs an account to be admin", "অ্যাডমিন হতে অ্যাকাউন্ট লাগবে")}
                        </span>
                      )}
                      {m.user_id && m.has_password ? (
                        <button className={smallBtn} onClick={() => makeResetLink(m)}>🔑 {tr("Reset password", "পাসওয়ার্ড রিসেট")}</button>
                      ) : null}
                      <button className={smallBtn} onClick={() => setEditing({ id: m.id, name: m.name })}>✏️ {tr("Rename", "নাম বদলান")}</button>
                      <button
                        className={smallBtn}
                        onClick={() => act(() => api(`/api/members/${m.id}`, { method: "PATCH", json: { active: !m.active } }))}
                      >
                        {m.active ? tr("Deactivate", "নিষ্ক্রিয় করুন") : tr("Activate", "সক্রিয় করুন")}
                      </button>
                      {!isMe && (
                        <button className={`${smallBtn} text-rose-600`} onClick={() => remove(m)}>🗑 {tr("Delete", "মুছুন")}</button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
            {tr(
              "Only members with their own login account can be made admin. If a member without an account signs up later, link them to their existing member when approving — then you can make them admin. Inactive members don't share the common bills.",
              "যে মেম্বার নিজে অ্যাকাউন্ট খুলেছে, শুধু তাকেই অ্যাডমিন বানানো যায়। অ্যাকাউন্ট ছাড়া মেম্বার পরে অ্যাকাউন্ট খুললে, অনুমোদনের সময় তাকে পুরনো মেম্বারের সাথে যুক্ত করে দিন — তারপর অ্যাডমিন বানাতে পারবেন। নিষ্ক্রিয় মেম্বার কমন বিলের ভাগে পড়বে না।"
            )}
          </p>
        </Card>

        <Card title={tr("Add member without account", "অ্যাকাউন্ট ছাড়া মেম্বার যোগ")} className="h-fit">
          <p className="mb-3 text-xs text-slate-500">
            {tr(
              "Add someone who doesn't need their own login. If they sign up later, you can link them to this member when approving.",
              "যার নিজের অ্যাকাউন্ট খোলার দরকার নেই, তাকে এখান থেকে যোগ করুন। পরে সে অ্যাকাউন্ট খুললে অনুমোদনের সময় এই মেম্বারের সাথে যুক্ত করে দিতে পারবেন।"
            )}
          </p>
          <form onSubmit={add} className="space-y-3">
            <input className={inputCls} placeholder={tr("Name", "নাম")} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input className={inputCls} placeholder={tr("Mobile (optional)", "মোবাইল (ঐচ্ছিক)")} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            {error && <p className="text-sm text-rose-600">{error}</p>}
            <button className={`${btnCls} w-full`}>+ {tr("Add", "যোগ করুন")}</button>
          </form>
        </Card>
      </div>

      {resetLink && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4" onClick={() => setResetLink(null)}>
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-slate-900">{tr(`Reset link for ${resetLink.name}`, `${resetLink.name} এর রিসেট লিংক`)}</h3>
            <p className="mt-1 text-sm text-slate-500">
              {tr(
                "Send this link to them (WhatsApp, SMS…). It works once, for 24 hours.",
                "লিংকটা তাকে পাঠান (WhatsApp, SMS…)। এটা ২৪ ঘণ্টার মধ্যে একবারই কাজ করবে।"
              )}
            </p>
            <textarea
              readOnly
              rows={3}
              value={resetLink.link}
              onFocus={(e) => e.target.select()}
              className={`${inputCls} mt-4 resize-none break-all font-mono text-xs`}
            />
            <div className="mt-4 flex justify-end gap-2">
              <button className={btnGhostCls} onClick={() => setResetLink(null)}>{tr("Close", "বন্ধ")}</button>
              <button className={btnCls} onClick={copyLink}>{resetLink.copied ? `✓ ${tr("Copied", "কপি হয়েছে")}` : tr("Copy link", "লিংক কপি করুন")}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
