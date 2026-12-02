import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource/jetbrains-mono/400.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "L.E.G.I.T Innovation Hub LMS", template: "%s | L.E.G.I.T Innovation Hub LMS" },
  description: "Set the exam. Share the link. Scores in seconds.",
};
export const viewport: Viewport = { themeColor: "#2563EB" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
