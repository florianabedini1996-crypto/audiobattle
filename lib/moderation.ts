// lib/moderation.ts
// Basic text moderation for user-visible fields (titles, names) that get shown
// live on stream. This is a lightweight blocklist, deliberately small — extend
// it or swap in a maintained list / moderation API for production. It normalizes
// common leetspeak substitutions so trivial evasions ("a$$") are still caught.

const BLOCKLIST: string[] = [
  // keep short + extendable; hard slurs should be added from a maintained source
  "fuck", "shit", "bitch", "asshole", "cunt", "nigger", "faggot", "retard",
  "whore", "slut", "rape", "nazi",
];

const LEET: Record<string, string> = {
  "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "$": "s", "@": "a", "!": "i",
};

function normalize(input: string): string {
  let s = input.toLowerCase();
  s = s.replace(/[013457$@!]/g, (c) => LEET[c] || c);
  s = s.replace(/[^a-z]/g, "");
  return s;
}

export function containsProfanity(text: string): boolean {
  if (!text) return false;
  const n = normalize(text);
  return BLOCKLIST.some((w) => n.includes(w));
}

/** Returns a friendly rejection message if the text is not allowed, else null. */
export function moderateText(text: string, field = "text"): string | null {
  if (containsProfanity(text)) {
    return `Please keep your ${field} clean — it will be shown live on stream.`;
  }
  return null;
}
