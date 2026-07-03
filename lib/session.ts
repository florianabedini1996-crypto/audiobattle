// lib/session.ts
// Persistent anonymous identity. A single opaque uuid per browser, kept in
// localStorage, is the "who am I" for the whole app: it becomes a room's
// host_session_id when you create one, a guest's session_id when you join, and
// the voter_session_id on every vote. Because it persists, a host can close the
// tab and return to their dashboard and still be recognized as the host.
"use client";

const SESSION_KEY = "ab_session_id";
const NAME_KEY = "ab_display_name";

function uuid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function getSessionId(): string {
  if (typeof window === "undefined") return "";
  let id = window.localStorage.getItem(SESSION_KEY);
  if (!id) {
    id = uuid();
    window.localStorage.setItem(SESSION_KEY, id);
  }
  return id;
}

export function getDisplayName(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(NAME_KEY) || "";
}

export function setDisplayName(name: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(NAME_KEY, name);
}

/** Remembers that this browser created a given room, for quick host re-entry. */
export function rememberHostedRoom(code: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(`ab_host_${code.toUpperCase()}`, "1");
}

export function isRememberedHost(code: string): boolean {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(`ab_host_${code.toUpperCase()}`) === "1";
}
