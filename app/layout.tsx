// app/layout.tsx
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "AudioBattle — Drop your sound. Let the crowd decide.",
  description:
    "Live audio submission battles for streamers, producers and communities. Create a Battle Event, collect Drops, run 1-vs-1 battles on stream.",
};

export const viewport: Viewport = {
  themeColor: "#070910",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="ab-root">{children}</body>
    </html>
  );
}
