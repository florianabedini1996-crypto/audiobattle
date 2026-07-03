// lib/monitoring.ts
// Lightweight error hook. Logs now; ready for Sentry without a hard dependency.
// To enable Sentry (Phase 0 optional): `npm i @sentry/nextjs`, run
// `npx @sentry/wizard@latest -i nextjs`, set NEXT_PUBLIC_SENTRY_DSN, then have
// captureError forward to Sentry.captureException. Until then this is a no-op
// beyond console logging, so it never affects the build or runtime.
export function captureError(err: unknown, context?: Record<string, unknown>) {
  // eslint-disable-next-line no-console
  console.error("[audiobattle]", err, context ?? "");
  // Phase 0 optional:
  // const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
  // if (dsn && typeof window !== "undefined" && (window as any).Sentry) {
  //   (window as any).Sentry.captureException(err, { extra: context });
  // }
}
