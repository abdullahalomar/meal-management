import { NextResponse } from "next/server";
import { queryOne, transaction } from "@/lib/db";
import { bad, guard, readJson } from "@/lib/api";
import { createResetToken } from "@/lib/auth";

type Account = { id: number; member_id: number; role: string; status: string; phone: string | null };

const adminCount = async () =>
  (await queryOne<{ n: number }>(`SELECT COUNT(*) n FROM users WHERE role = 'admin' AND status = 'approved'`))?.n ?? 0;

// approve (optionally linking the account to an existing member), make_admin, remove_admin, reset_link
export async function POST(req: Request, ctx: RouteContext<"/api/admin/accounts/[id]">) {
  const { user, denied } = await guard({ admin: true });
  if (denied) return denied;
  const { id } = await ctx.params;
  const body = await readJson<{ action?: string; linkMemberId?: number | null }>(req);
  const account = await queryOne<Account>(`SELECT id, member_id, role, status, phone FROM users WHERE id = ?`, [id]);
  if (!account) return bad("Account not found", "অ্যাকাউন্ট পাওয়া যায়নি", 404);

  switch (body?.action) {
    case "approve": {
      const link = body.linkMemberId ? Number(body.linkMemberId) : null;
      if (link && link !== account.member_id) {
        // Attach the account to an existing member (keeps their old meals/deposits) and drop the auto-created one
        const target = await queryOne<{ id: number; taken: number }>(
          `SELECT m.id, EXISTS(SELECT 1 FROM users WHERE member_id = m.id) AS taken FROM members m WHERE m.id = ?`,
          [link]
        );
        if (!target) return bad("Member not found", "মেম্বার পাওয়া যায়নি", 404);
        if (target.taken) return bad("This member is already linked to an account", "এই মেম্বারের সাথে আগেই একটা অ্যাকাউন্ট যুক্ত আছে");
        await transaction([
          { sql: `UPDATE users SET member_id = ?, status = 'approved' WHERE id = ?`, args: [link, account.id] },
          { sql: `UPDATE members SET active = 1, phone = COALESCE(phone, (SELECT phone FROM users WHERE id = ?)) WHERE id = ?`, args: [account.id, link] },
          { sql: `DELETE FROM members WHERE id = ?`, args: [account.member_id] },
        ]);
      } else {
        await transaction([
          { sql: `UPDATE users SET status = 'approved' WHERE id = ?`, args: [account.id] },
          { sql: `UPDATE members SET active = 1 WHERE id = ?`, args: [account.member_id] },
        ]);
      }
      break;
    }
    case "make_admin":
      if (account.status !== "approved") return bad("Approve the account first", "আগে অনুমোদন দিন");
      await transaction([{ sql: `UPDATE users SET role = 'admin' WHERE id = ?`, args: [account.id] }]);
      break;
    case "remove_admin":
      if (account.role !== "admin") break;
      if ((await adminCount()) <= 1) return bad("There must be at least one admin", "অন্তত একজন অ্যাডমিন থাকতে হবে");
      await transaction([{ sql: `UPDATE users SET role = 'member' WHERE id = ?`, args: [account.id] }]);
      break;
    case "reset_link": {
      // Only phone accounts log in with a password; Google-only accounts have nothing to reset
      if (!account.phone) return bad("This account signs in with Google and has no password", "এই অ্যাকাউন্ট Google দিয়ে লগইন করে, এর কোনো পাসওয়ার্ড নেই");
      const token = await createResetToken(account.id);
      const origin = process.env.APP_URL?.replace(/\/$/, "") || new URL(req.url).origin;
      await transaction([{ sql: `DELETE FROM reset_requests WHERE user_id = ?`, args: [account.id] }]);
      return NextResponse.json({ ok: true, link: `${origin}/reset-password?token=${token}` });
    }
    default:
      return bad("Invalid action", "ভুল অ্যাকশন");
  }

  // If an admin removed their own admin role, the client reloads to drop admin screens
  return NextResponse.json({ ok: true, self: account.id === user.id });
}
