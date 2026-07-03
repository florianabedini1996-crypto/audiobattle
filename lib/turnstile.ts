// lib/turnstile.ts
// Cloudflare Turnstile verification (bot protection). If TURNSTILE_SECRET_KEY
// is not set (e.g. local dev), verification is skipped so nothing breaks. The
// client widget (components/Turnstile.tsx) only renders when the public site
// key is set, and otherwise returns an empty token that this accepts.
import "server-only";

export async function verifyTurnstile(token: string | undefined | null, ip?: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true; // not configured → skip (dev / pre-launch)
  if (!token) return false;
  try {
    const body = new URLSearchParams({ secret, response: token });
    if (ip) body.append("remoteip", ip);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body,
    });
    const data = (await res.json()) as { success: boolean };
    return !!data.success;
  } catch {
    return false;
  }
}
