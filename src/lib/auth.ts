// Shared-password login. If APP_PASSWORD is not set (local use), login is disabled.
export const SESSION_COOKIE = "mm_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30 days

export const authEnabled = () => !!process.env.APP_PASSWORD;

async function sha256(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

// The cookie holds a hash of the password, so changing APP_PASSWORD logs everyone out
export function sessionToken() {
  return sha256(`meal-manager:${process.env.APP_PASSWORD}`);
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function isValidSession(value: string | undefined) {
  if (!authEnabled()) return true;
  return !!value && safeEqual(value, await sessionToken());
}

export async function checkPassword(password: string) {
  return authEnabled() && safeEqual(await sha256(password), await sha256(process.env.APP_PASSWORD!));
}
