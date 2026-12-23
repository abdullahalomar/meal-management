import { LANG_COOKIE } from "./constants";

export async function api<T = unknown>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, ...rest } = init ?? {};
  const res = await fetch(url, {
    ...rest,
    headers: json !== undefined ? { "Content-Type": "application/json" } : rest.headers,
    body: json !== undefined ? JSON.stringify(json) : rest.body,
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!url.startsWith("/api/auth/")) {
    // full reload so no page keeps showing data from the old session
    if (res.status === 401) {
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
    } else if (res.status === 403 && (data as { code?: string }).code === "pending") {
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = "/pending";
    }
  }
  if (!res.ok) {
    const { error, error_bn } = data as { error?: string; error_bn?: string };
    const bn = document.cookie.includes(`${LANG_COOKIE}=bn`);
    throw new Error((bn ? error_bn : error) ?? error ?? (bn ? "কিছু একটা সমস্যা হয়েছে" : "Something went wrong"));
  }
  return data as T;
}

export type Member = {
  id: number;
  name: string;
  phone: string | null;
  active: number;
  created_at: string;
  user_id: number | null;
  role: "admin" | "member" | null;
  status: "pending" | "approved" | null;
  email: string | null;
  has_google: number | null;
  has_password: number | null;
  reset_requested: number | null;
};

export type Me = {
  id: number;
  member_id: number;
  name: string;
  phone: string | null;
  email: string | null;
  role: "admin" | "member";
  status: "pending" | "approved";
};

export async function logout() {
  await fetch("/api/auth/logout", { method: "POST" });
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.href = "/login";
}
