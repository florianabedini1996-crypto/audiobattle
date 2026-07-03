// lib/constants.ts
import type { SubmissionType } from "@/types/audiobattle";

export const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const SUBMISSION_TYPES: [SubmissionType, string][] = [
  ["both", "Uploads + Links"],
  ["uploads", "Uploads only"],
  ["links", "Links only"],
];
export const MAX_UPLOAD_BYTES = 20 * 1024 * 1024; // 20 MB (matches bucket cap)
export const PRESENCE_TTL_MS = 12_000;
